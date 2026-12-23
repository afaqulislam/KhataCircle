import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Firestore,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  clampString,
  getTodayIsoDate,
  hashEmailForDirectory,
  MAX_DESCRIPTION_LENGTH,
  MAX_NAME_LENGTH,
  MAX_NOTE_LENGTH,
  MAX_TITLE_LENGTH,
  normalizeEmail,
} from '../lib/validation';
import type {
  Activity,
  ActivityType,
  CurrencyCode,
  Expense,
  Group,
  GroupMemberSnapshot,
  ReceiptMeta,
  Settlement,
  SplitMethod,
  UserProfile,
} from '../types';

function requireDb(): Firestore {
  if (!db) {
    throw new Error('Unable to connect to the ledger service right now. Please try again shortly.');
  }
  return db;
}

function generateId(prefix: string): string {
  const rand = crypto.randomUUID().replace(/-/g, '').slice(0, 16);
  return `${prefix}_${rand}`;
}

function buildActivityPayload(params: {
  groupId: string;
  memberIds: string[];
  actorId: string;
  actorName: string;
  type: ActivityType;
  summary: string;
  relatedId: string;
}): { id: string; data: Record<string, unknown> } {
  const activityId = generateId('act');
  return {
    id: activityId,
    data: {
      id: activityId,
      groupId: params.groupId,
      memberIds: params.memberIds,
      actorId: params.actorId,
      actorName: clampString(params.actorName, MAX_NAME_LENGTH) || 'Member',
      type: params.type,
      summary: clampString(params.summary, MAX_NOTE_LENGTH),
      relatedId: params.relatedId,
      createdAt: serverTimestamp(),
    },
  };
}

/**
 * Fetches the latest group document so mutations always submit current memberIds
 * and avoid false permission-denied failures when another tab added a member.
 */
async function fetchFreshGroup(groupId: string, fallback: Group): Promise<Group> {
  const snap = await getDoc(doc(requireDb(), 'groups', groupId));
  if (!snap.exists()) {
    return fallback;
  }
  return snap.data() as Group;
}

export async function upsertUserProfileAndDirectory(params: {
  uid: string;
  name: string;
  email: string;
  defaultCurrency?: CurrencyCode;
}): Promise<UserProfile> {
  const firestore = requireDb();
  const userRef = doc(firestore, 'users', params.uid);
  const cleanName = clampString(params.name || params.email.split('@')[0] || 'Member', MAX_NAME_LENGTH);
  const cleanEmail = normalizeEmail(params.email);
  const emailHash = await hashEmailForDirectory(cleanEmail);
  const dirRef = doc(firestore, 'userDirectory', emailHash);

  try {
    const [existingSnap, dirSnap] = await Promise.all([getDoc(userRef), getDoc(dirRef)]);

    if (existingSnap.exists()) {
      const existingData = existingSnap.data() as UserProfile;
      // Ensure directory entry exists and stays aligned with current display name
      if (!dirSnap.exists()) {
        await setDoc(dirRef, {
          uid: params.uid,
          name: existingData.name,
          updatedAt: serverTimestamp(),
        });
      } else {
        const dirData = dirSnap.data() as { uid: string; name: string };
        if (dirData.uid === params.uid && dirData.name !== existingData.name) {
          await updateDoc(dirRef, {
            name: existingData.name,
            updatedAt: serverTimestamp(),
          });
        }
      }
      return existingData;
    }

    // Commit new user profile and directory lookup entry atomically
    const batch = writeBatch(firestore);
    const newProfilePayload = {
      uid: params.uid,
      name: cleanName,
      email: cleanEmail,
      defaultCurrency: params.defaultCurrency ?? 'PKR',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    batch.set(userRef, newProfilePayload);

    if (dirSnap.exists()) {
      const dirData = dirSnap.data() as { uid: string };
      if (dirData.uid === params.uid) {
        batch.update(dirRef, {
          name: cleanName,
          updatedAt: serverTimestamp(),
        });
      }
    } else {
      batch.set(dirRef, {
        uid: params.uid,
        name: cleanName,
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();

    return {
      uid: params.uid,
      name: cleanName,
      email: cleanEmail,
      defaultCurrency: params.defaultCurrency ?? 'PKR',
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${params.uid}`);
  }
}

export async function updateUserProfile(
  uid: string,
  email: string,
  updates: { name: string; defaultCurrency: CurrencyCode }
): Promise<void> {
  const cleanName = clampString(updates.name, MAX_NAME_LENGTH);
  if (!cleanName) {
    throw new Error('Display name cannot be empty.');
  }
  const firestore = requireDb();
  const userRef = doc(firestore, 'users', uid);
  const emailHash = await hashEmailForDirectory(email);
  const dirRef = doc(firestore, 'userDirectory', emailHash);

  try {
    const [dirSnap, groupsSnap] = await Promise.all([
      getDoc(dirRef),
      getDocs(query(collection(firestore, 'groups'), where('memberIds', 'array-contains', uid))),
    ]);

    const batch = writeBatch(firestore);
    batch.update(userRef, {
      name: cleanName,
      defaultCurrency: updates.defaultCurrency,
      updatedAt: serverTimestamp(),
    });

    if (dirSnap.exists()) {
      batch.update(dirRef, {
        name: cleanName,
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.set(dirRef, {
        uid,
        name: cleanName,
        updatedAt: serverTimestamp(),
      });
    }

    // Propagate updated display name to member snapshots in all groups the user belongs to
    const groupDocs = groupsSnap.docs;
    groupDocs.slice(0, 400).forEach((groupDoc) => {
      const grp = groupDoc.data() as Group;
      const existingMember = grp.members[uid];
      if (!existingMember || existingMember.name === cleanName) return;
      batch.update(groupDoc.ref, {
        members: {
          ...grp.members,
          [uid]: {
            ...existingMember,
            name: cleanName,
          },
        },
        updatedAt: serverTimestamp(),
      });
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
  }
}

export async function lookupRegisteredUserByEmail(
  email: string
): Promise<{ uid: string; name: string; email: string } | null> {
  const normalized = normalizeEmail(email);
  const emailHash = await hashEmailForDirectory(normalized);
  const path = `userDirectory/${emailHash}`;

  try {
    const snap = await getDoc(doc(requireDb(), 'userDirectory', emailHash));
    if (!snap.exists()) return null;
    const data = snap.data() as { uid: string; name: string };
    return {
      uid: data.uid,
      name: data.name,
      email: normalized,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function createGroup(params: {
  name: string;
  description: string;
  currency: CurrencyCode;
  creator: UserProfile;
  initialMemberEmails?: string[];
}): Promise<string> {
  const firestore = requireDb();
  const groupId = generateId('grp');
  const path = `groups/${groupId}`;

  const memberIds: string[] = [params.creator.uid];
  const members: Record<string, GroupMemberSnapshot> = {
    [params.creator.uid]: {
      uid: params.creator.uid,
      name: clampString(params.creator.name, MAX_NAME_LENGTH),
      email: normalizeEmail(params.creator.email),
      role: 'owner',
    },
  };

  if (params.initialMemberEmails && params.initialMemberEmails.length > 0) {
    const uniqueEmails = Array.from(new Set(params.initialMemberEmails.map(normalizeEmail)));
    const results = await Promise.all(
      uniqueEmails.map(async (em) => ({
        email: em,
        found: await lookupRegisteredUserByEmail(em),
      }))
    );

    for (const { email, found } of results) {
      if (!found) {
        throw new Error(`No registered KhataCircle account found for ${email}.`);
      }
      if (!memberIds.includes(found.uid)) {
        if (memberIds.length >= 50) {
          throw new Error('Groups can contain at most 50 members.');
        }
        memberIds.push(found.uid);
        members[found.uid] = {
          uid: found.uid,
          name: clampString(found.name, MAX_NAME_LENGTH),
          email: found.email,
          role: 'member',
        };
      }
    }
  }

  const activity = buildActivityPayload({
    groupId,
    memberIds,
    actorId: params.creator.uid,
    actorName: params.creator.name,
    type: 'group_created',
    summary: `Created group "${clampString(params.name, 80)}" (${params.currency})`,
    relatedId: groupId,
  });

  try {
    // Atomic commit of group + initial activity using getAfter() rule verification
    const batch = writeBatch(firestore);
    batch.set(doc(firestore, 'groups', groupId), {
      id: groupId,
      name: clampString(params.name, MAX_NAME_LENGTH),
      description: clampString(params.description, MAX_DESCRIPTION_LENGTH),
      currency: params.currency,
      createdBy: params.creator.uid,
      memberIds,
      members,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(firestore, 'activities', activity.id), activity.data);
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }

  return groupId;
}

export async function addMemberToGroup(params: {
  group: Group;
  email: string;
  actor: UserProfile;
}): Promise<GroupMemberSnapshot> {
  const firestore = requireDb();
  const cleanEmail = normalizeEmail(params.email);
  const found = await lookupRegisteredUserByEmail(cleanEmail);
  if (!found) {
    throw new Error(
      `No registered KhataCircle account found for ${cleanEmail}. Ask them to sign up first.`
    );
  }

  const newMember: GroupMemberSnapshot = {
    uid: found.uid,
    name: clampString(found.name, MAX_NAME_LENGTH),
    email: found.email,
    role: 'member',
  };

  const groupRef = doc(firestore, 'groups', params.group.id);
  let nextMemberIds: string[] = [];

  try {
    // Use a transaction so concurrent member invites never overwrite each other
    await runTransaction(firestore, async (tx) => {
      const snap = await tx.get(groupRef);
      if (!snap.exists()) {
        throw new Error('This group no longer exists.');
      }
      const latest = snap.data() as Group;
      if (latest.memberIds.includes(found.uid)) {
        throw new Error(`${found.name} is already a member of this group.`);
      }
      if (latest.memberIds.length >= 50) {
        throw new Error('This group has reached the maximum of 50 members.');
      }

      nextMemberIds = [...latest.memberIds, found.uid];
      tx.update(groupRef, {
        memberIds: nextMemberIds,
        members: {
          ...latest.members,
          [found.uid]: newMember,
        },
        updatedAt: serverTimestamp(),
      });
    });

    // Sync memberIds across existing group expenses, settlements, and activities
    const [expSnap, stlSnap, actSnap] = await Promise.all([
      getDocs(
        query(
          collection(firestore, 'expenses'),
          where('groupId', '==', params.group.id),
          where('memberIds', 'array-contains', params.actor.uid)
        )
      ),
      getDocs(
        query(
          collection(firestore, 'settlements'),
          where('groupId', '==', params.group.id),
          where('memberIds', 'array-contains', params.actor.uid)
        )
      ),
      getDocs(
        query(
          collection(firestore, 'activities'),
          where('groupId', '==', params.group.id),
          where('memberIds', 'array-contains', params.actor.uid)
        )
      ),
    ]);

    const allRefs: { ref: ReturnType<typeof doc>; hasUpdatedAt: boolean }[] = [];
    expSnap.forEach((d) => allRefs.push({ ref: d.ref, hasUpdatedAt: true }));
    stlSnap.forEach((d) => allRefs.push({ ref: d.ref, hasUpdatedAt: true }));
    actSnap.forEach((d) => allRefs.push({ ref: d.ref, hasUpdatedAt: false }));

    const activity = buildActivityPayload({
      groupId: params.group.id,
      memberIds: nextMemberIds,
      actorId: params.actor.uid,
      actorName: params.actor.name,
      type: 'member_added',
      summary: `Added ${newMember.name} (${newMember.email}) to ${params.group.name}`,
      relatedId: found.uid,
    });

    if (allRefs.length === 0) {
      await setDoc(doc(firestore, 'activities', activity.id), activity.data);
    } else {
      for (let i = 0; i < allRefs.length; i += 399) {
        const batch = writeBatch(firestore);
        const chunk = allRefs.slice(i, i + 399);
        for (const item of chunk) {
          if (item.hasUpdatedAt) {
            batch.update(item.ref, {
              memberIds: nextMemberIds,
              updatedAt: serverTimestamp(),
            });
          } else {
            batch.update(item.ref, {
              memberIds: nextMemberIds,
            });
          }
        }
        if (i + 399 >= allRefs.length) {
          batch.set(doc(firestore, 'activities', activity.id), activity.data);
        }
        await batch.commit();
      }
    }
  } catch (error) {
    if (
      error instanceof Error &&
      (error.message.includes('already a member') ||
        error.message.includes('maximum of 50 members') ||
        error.message.includes('no longer exists'))
    ) {
      throw error;
    }
    handleFirestoreError(error, OperationType.UPDATE, `groups/${params.group.id}`);
  }

  return newMember;
}

export async function createExpense(params: {
  group: Group;
  title: string;
  description: string;
  category: string;
  amountMinor: number;
  paidBy: string;
  splitMethod: SplitMethod;
  participantIds: string[];
  splits: Record<string, number>;
  expenseDate: string;
  receiptMeta?: ReceiptMeta;
  actor: UserProfile;
}): Promise<string> {
  const firestore = requireDb();
  const expenseId = generateId('exp');
  const path = `expenses/${expenseId}`;

  try {
    const freshGroup = await fetchFreshGroup(params.group.id, params.group);
    const uniqueParticipants = Array.from(new Set(params.participantIds));
    const alignedSplits: Record<string, number> = {};
    for (const uid of uniqueParticipants) {
      alignedSplits[uid] = Math.trunc(params.splits[uid] ?? 0);
    }

    const payload: Record<string, unknown> = {
      id: expenseId,
      groupId: freshGroup.id,
      memberIds: freshGroup.memberIds,
      title: clampString(params.title, MAX_TITLE_LENGTH),
      description: clampString(params.description, MAX_DESCRIPTION_LENGTH),
      category: clampString(params.category, 60),
      currency: freshGroup.currency,
      amountMinor: Math.trunc(params.amountMinor),
      paidBy: params.paidBy,
      splitMethod: params.splitMethod,
      participantIds: uniqueParticipants,
      splits: alignedSplits,
      expenseDate: params.expenseDate,
      createdBy: params.actor.uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    if (params.receiptMeta) {
      payload.receiptMeta = params.receiptMeta;
    }

    const activity = buildActivityPayload({
      groupId: freshGroup.id,
      memberIds: freshGroup.memberIds,
      actorId: params.actor.uid,
      actorName: params.actor.name,
      type: 'expense_created',
      summary: `Recorded "${clampString(params.title, 80)}" (${freshGroup.currency} ${(params.amountMinor / 100).toFixed(2)})`,
      relatedId: expenseId,
    });

    const batch = writeBatch(firestore);
    batch.set(doc(firestore, 'expenses', expenseId), payload);
    batch.set(doc(firestore, 'activities', activity.id), activity.data);
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }

  return expenseId;
}

export async function deleteExpense(params: {
  expense: Expense;
  group: Group;
  actor: UserProfile;
}): Promise<void> {
  const firestore = requireDb();
  const path = `expenses/${params.expense.id}`;

  try {
    const freshGroup = await fetchFreshGroup(params.group.id, params.group);
    const activity = buildActivityPayload({
      groupId: freshGroup.id,
      memberIds: freshGroup.memberIds,
      actorId: params.actor.uid,
      actorName: params.actor.name,
      type: 'expense_deleted',
      summary: `Deleted expense "${clampString(params.expense.title, 80)}"`,
      relatedId: params.expense.id,
    });

    const batch = writeBatch(firestore);
    batch.delete(doc(firestore, 'expenses', params.expense.id));
    batch.set(doc(firestore, 'activities', activity.id), activity.data);
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function recordSettlement(params: {
  group: Group;
  fromUserId: string;
  toUserId: string;
  amountMinor: number;
  status: 'pending' | 'paid';
  note: string;
  settledDate?: string;
  actor: UserProfile;
}): Promise<string> {
  const firestore = requireDb();
  const settlementId = generateId('stl');
  const path = `settlements/${settlementId}`;
  const dateStr = params.settledDate || getTodayIsoDate();

  try {
    const freshGroup = await fetchFreshGroup(params.group.id, params.group);
    const fromName = freshGroup.members[params.fromUserId]?.name || 'Member';
    const toName = freshGroup.members[params.toUserId]?.name || 'Member';

    const activity = buildActivityPayload({
      groupId: freshGroup.id,
      memberIds: freshGroup.memberIds,
      actorId: params.actor.uid,
      actorName: params.actor.name,
      type: params.status === 'paid' ? 'settlement_marked_paid' : 'settlement_recorded',
      summary:
        params.status === 'paid'
          ? `Marked settlement paid: ${fromName} -> ${toName} (${freshGroup.currency} ${(params.amountMinor / 100).toFixed(2)})`
          : `Recorded pending settlement: ${fromName} -> ${toName} (${freshGroup.currency} ${(params.amountMinor / 100).toFixed(2)})`,
      relatedId: settlementId,
    });

    const batch = writeBatch(firestore);
    batch.set(doc(firestore, 'settlements', settlementId), {
      id: settlementId,
      groupId: freshGroup.id,
      memberIds: freshGroup.memberIds,
      fromUserId: params.fromUserId,
      toUserId: params.toUserId,
      amountMinor: Math.trunc(params.amountMinor),
      currency: freshGroup.currency,
      status: params.status,
      note: clampString(params.note, MAX_NOTE_LENGTH),
      settledDate: dateStr,
      recordedBy: params.actor.uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(firestore, 'activities', activity.id), activity.data);
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }

  return settlementId;
}

export async function markSettlementAsPaid(params: {
  settlement: Settlement;
  group: Group;
  note?: string;
  actor: UserProfile;
}): Promise<void> {
  const firestore = requireDb();
  const path = `settlements/${params.settlement.id}`;

  try {
    const freshGroup = await fetchFreshGroup(params.group.id, params.group);
    const fromName = freshGroup.members[params.settlement.fromUserId]?.name || 'Member';
    const toName = freshGroup.members[params.settlement.toUserId]?.name || 'Member';

    const activity = buildActivityPayload({
      groupId: freshGroup.id,
      memberIds: freshGroup.memberIds,
      actorId: params.actor.uid,
      actorName: params.actor.name,
      type: 'settlement_marked_paid',
      summary: `Confirmed settlement paid: ${fromName} -> ${toName} (${freshGroup.currency} ${(params.settlement.amountMinor / 100).toFixed(2)})`,
      relatedId: params.settlement.id,
    });

    const batch = writeBatch(firestore);
    batch.update(doc(firestore, 'settlements', params.settlement.id), {
      status: 'paid',
      settledDate: getTodayIsoDate(),
      note: clampString(params.note ?? params.settlement.note, MAX_NOTE_LENGTH),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(firestore, 'activities', activity.id), activity.data);
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function subscribeUserGroups(
  uid: string,
  onData: (groups: Group[]) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const q = query(collection(requireDb(), 'groups'), where('memberIds', 'array-contains', uid));
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs.map((d) => d.data() as Group);
      items.sort((a, b) => {
        const ta = a.updatedAt?.toMillis?.() ?? 0;
        const tb = b.updatedAt?.toMillis?.() ?? 0;
        return tb - ta;
      });
      onData(items);
    },
    (error) => {
      if (onError) onError(error);
    }
  );
}

export function subscribeUserExpenses(
  uid: string,
  onData: (expenses: Expense[]) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const q = query(collection(requireDb(), 'expenses'), where('memberIds', 'array-contains', uid));
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs.map((d) => d.data() as Expense);
      items.sort((a, b) => {
        const dateCmp = b.expenseDate.localeCompare(a.expenseDate);
        if (dateCmp !== 0) return dateCmp;
        const ta = a.createdAt?.toMillis?.() ?? 0;
        const tb = b.createdAt?.toMillis?.() ?? 0;
        return tb - ta;
      });
      onData(items);
    },
    (error) => {
      if (onError) onError(error);
    }
  );
}

export function subscribeUserSettlements(
  uid: string,
  onData: (settlements: Settlement[]) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const q = query(collection(requireDb(), 'settlements'), where('memberIds', 'array-contains', uid));
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs.map((d) => d.data() as Settlement);
      items.sort((a, b) => {
        const ta = a.createdAt?.toMillis?.() ?? 0;
        const tb = b.createdAt?.toMillis?.() ?? 0;
        return tb - ta;
      });
      onData(items);
    },
    (error) => {
      if (onError) onError(error);
    }
  );
}

export function subscribeUserActivities(
  uid: string,
  onData: (activities: Activity[]) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  let cancelled = false;
  let fallbackUnsub: Unsubscribe | null = null;

  const q = query(
    collection(requireDb(), 'activities'),
    where('memberIds', 'array-contains', uid),
    orderBy('createdAt', 'desc'),
    limit(250)
  );

  const primaryUnsub = onSnapshot(
    q,
    (snap) => {
      const items = snap.docs.map((d) => d.data() as Activity);
      onData(items);
    },
    (error) => {
      if (cancelled) return;
      // Fallback if composite index is still building or missing — tracked and cleaned up on unsubscribe
      const errMsg = error instanceof Error ? error.message.toLowerCase() : '';
      if (errMsg.includes('index')) {
        const fallbackQ = query(
          collection(requireDb(), 'activities'),
          where('memberIds', 'array-contains', uid)
        );
        fallbackUnsub = onSnapshot(
          fallbackQ,
          (snap) => {
            const items = snap.docs.map((d) => d.data() as Activity);
            items.sort((a, b) => {
              const ta = a.createdAt?.toMillis?.() ?? 0;
              const tb = b.createdAt?.toMillis?.() ?? 0;
              return tb - ta;
            });
            onData(items.slice(0, 250));
          },
          (err2) => {
            if (onError) onError(err2);
          }
        );
        return;
      }
      if (onError) onError(error);
    }
  );

  return () => {
    cancelled = true;
    primaryUnsub();
    if (fallbackUnsub) {
      fallbackUnsub();
    }
  };
}

export function subscribeExpenseById(
  expenseId: string,
  onData: (expense: Expense | null) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  return onSnapshot(
    doc(requireDb(), 'expenses', expenseId),
    (snap) => {
      onData(snap.exists() ? (snap.data() as Expense) : null);
    },
    (error) => {
      if (onError) onError(error);
    }
  );
}
