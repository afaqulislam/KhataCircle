import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Firestore,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';

function requireDb(): Firestore {
  if (!db) {
    throw new Error(
      'Database is not configured. Set VITE_FIREBASE_* environment variables and redeploy.'
    );
  }
  return db;
}
import {
  clampString,
  getTodayIsoDate,
  hashEmailForDirectory,
  MAX_DESCRIPTION_LENGTH,
  MAX_NAME_LENGTH,
  MAX_NOTE_LENGTH,
  MAX_TITLE_LENGTH,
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

function generateId(prefix: string): string {
  const rand = crypto.randomUUID().replace(/-/g, '').slice(0, 16);
  return `${prefix}_${rand}`;
}

export async function upsertUserProfileAndDirectory(params: {
  uid: string;
  name: string;
  email: string;
  defaultCurrency?: CurrencyCode;
}): Promise<UserProfile> {
  const userRef = doc(requireDb(), 'users', params.uid);
  const cleanName = clampString(params.name || params.email.split('@')[0] || 'Member', MAX_NAME_LENGTH);
  const cleanEmail = params.email.trim().toLowerCase();
  const emailHash = await hashEmailForDirectory(cleanEmail);
  const dirRef = doc(requireDb(), 'userDirectory', emailHash);

  try {
    const existingSnap = await getDoc(userRef);
    if (existingSnap.exists()) {
      const existingData = existingSnap.data() as UserProfile;
      // Sync directory name if needed
      const dirSnap = await getDoc(dirRef);
      if (!dirSnap.exists()) {
        await setDoc(dirRef, {
          uid: params.uid,
          name: existingData.name,
          updatedAt: serverTimestamp(),
        });
      }
      return existingData;
    }

    const newProfile: Omit<UserProfile, 'createdAt' | 'updatedAt'> & {
      createdAt: ReturnType<typeof serverTimestamp>;
      updatedAt: ReturnType<typeof serverTimestamp>;
    } = {
      uid: params.uid,
      name: cleanName,
      email: cleanEmail,
      defaultCurrency: params.defaultCurrency ?? 'PKR',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    await setDoc(userRef, newProfile);

    const dirSnap = await getDoc(dirRef);
    if (dirSnap.exists()) {
      await updateDoc(dirRef, {
        name: cleanName,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(dirRef, {
        uid: params.uid,
        name: cleanName,
        updatedAt: serverTimestamp(),
      });
    }

    const createdSnap = await getDoc(userRef);
    return createdSnap.data() as UserProfile;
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
  const userRef = doc(requireDb(), 'users', uid);
  const emailHash = await hashEmailForDirectory(email);
  const dirRef = doc(requireDb(), 'userDirectory', emailHash);

  try {
    await updateDoc(userRef, {
      name: cleanName,
      defaultCurrency: updates.defaultCurrency,
      updatedAt: serverTimestamp(),
    });
    const dirSnap = await getDoc(dirRef);
    if (dirSnap.exists()) {
      await updateDoc(dirRef, {
        name: cleanName,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(dirRef, {
        uid,
        name: cleanName,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
  }
}

export async function lookupRegisteredUserByEmail(
  email: string
): Promise<{ uid: string; name: string; email: string } | null> {
  const normalized = email.trim().toLowerCase();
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

async function logActivity(params: {
  groupId: string;
  memberIds: string[];
  actorId: string;
  actorName: string;
  type: ActivityType;
  summary: string;
  relatedId: string;
}): Promise<void> {
  const activityId = generateId('act');
  const path = `activities/${activityId}`;
  try {
    await setDoc(doc(requireDb(), 'activities', activityId), {
      id: activityId,
      groupId: params.groupId,
      memberIds: params.memberIds,
      actorId: params.actorId,
      actorName: clampString(params.actorName, MAX_NAME_LENGTH) || 'Member',
      type: params.type,
      summary: clampString(params.summary, MAX_NOTE_LENGTH),
      relatedId: params.relatedId,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function createGroup(params: {
  name: string;
  description: string;
  currency: CurrencyCode;
  creator: UserProfile;
  initialMemberEmails?: string[];
}): Promise<string> {
  const groupId = generateId('grp');
  const path = `groups/${groupId}`;

  const memberIds: string[] = [params.creator.uid];
  const members: Record<string, GroupMemberSnapshot> = {
    [params.creator.uid]: {
      uid: params.creator.uid,
      name: clampString(params.creator.name, MAX_NAME_LENGTH),
      email: params.creator.email.trim().toLowerCase(),
      role: 'owner',
    },
  };

  if (params.initialMemberEmails && params.initialMemberEmails.length > 0) {
    for (const rawEmail of params.initialMemberEmails) {
      const found = await lookupRegisteredUserByEmail(rawEmail);
      if (!found) {
        throw new Error(`No registered KhataCircle account found for ${rawEmail.trim()}.`);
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

  try {
    await setDoc(doc(requireDb(), 'groups', groupId), {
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
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }

  await logActivity({
    groupId,
    memberIds,
    actorId: params.creator.uid,
    actorName: params.creator.name,
    type: 'group_created',
    summary: `Created group "${clampString(params.name, 80)}" (${params.currency})`,
    relatedId: groupId,
  });

  return groupId;
}

export async function addMemberToGroup(params: {
  group: Group;
  email: string;
  actor: UserProfile;
}): Promise<GroupMemberSnapshot> {
  const cleanEmail = params.email.trim().toLowerCase();
  const found = await lookupRegisteredUserByEmail(cleanEmail);
  if (!found) {
    throw new Error(
      `No registered KhataCircle account found for ${cleanEmail}. Ask them to sign up first.`
    );
  }

  if (params.group.memberIds.includes(found.uid)) {
    throw new Error(`${found.name} is already a member of this group.`);
  }
  if (params.group.memberIds.length >= 50) {
    throw new Error('This group has reached the maximum of 50 members.');
  }

  const nextMemberIds = [...params.group.memberIds, found.uid];
  const newMember: GroupMemberSnapshot = {
    uid: found.uid,
    name: clampString(found.name, MAX_NAME_LENGTH),
    email: found.email,
    role: 'member',
  };
  const nextMembers: Record<string, GroupMemberSnapshot> = {
    ...params.group.members,
    [found.uid]: newMember,
  };

  try {
    await updateDoc(doc(requireDb(), 'groups', params.group.id), {
      memberIds: nextMemberIds,
      members: nextMembers,
      updatedAt: serverTimestamp(),
    });

    // Sync memberIds across existing group expenses, settlements, and activities
    const [expSnap, stlSnap, actSnap] = await Promise.all([
      getDocs(
        query(
          collection(requireDb(), 'expenses'),
          where('groupId', '==', params.group.id),
          where('memberIds', 'array-contains', params.actor.uid)
        )
      ),
      getDocs(
        query(
          collection(requireDb(), 'settlements'),
          where('groupId', '==', params.group.id),
          where('memberIds', 'array-contains', params.actor.uid)
        )
      ),
      getDocs(
        query(
          collection(requireDb(), 'activities'),
          where('groupId', '==', params.group.id),
          where('memberIds', 'array-contains', params.actor.uid)
        )
      ),
    ]);

    const allRefs: { ref: ReturnType<typeof doc>; hasUpdatedAt: boolean }[] = [];
    expSnap.forEach((d) => allRefs.push({ ref: d.ref, hasUpdatedAt: true }));
    stlSnap.forEach((d) => allRefs.push({ ref: d.ref, hasUpdatedAt: true }));
    actSnap.forEach((d) => allRefs.push({ ref: d.ref, hasUpdatedAt: false }));

    for (let i = 0; i < allRefs.length; i += 400) {
      const batch = writeBatch(requireDb());
      const chunk = allRefs.slice(i, i + 400);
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
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `groups/${params.group.id}`);
  }

  await logActivity({
    groupId: params.group.id,
    memberIds: nextMemberIds,
    actorId: params.actor.uid,
    actorName: params.actor.name,
    type: 'member_added',
    summary: `Added ${newMember.name} (${newMember.email}) to ${params.group.name}`,
    relatedId: found.uid,
  });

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
  const expenseId = generateId('exp');
  const path = `expenses/${expenseId}`;

  const payload: Record<string, unknown> = {
    id: expenseId,
    groupId: params.group.id,
    memberIds: params.group.memberIds,
    title: clampString(params.title, MAX_TITLE_LENGTH),
    description: clampString(params.description, MAX_DESCRIPTION_LENGTH),
    category: clampString(params.category, 60),
    currency: params.group.currency,
    amountMinor: Math.trunc(params.amountMinor),
    paidBy: params.paidBy,
    splitMethod: params.splitMethod,
    participantIds: params.participantIds,
    splits: params.splits,
    expenseDate: params.expenseDate,
    createdBy: params.actor.uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (params.receiptMeta) {
    payload.receiptMeta = params.receiptMeta;
  }

  try {
    await setDoc(doc(requireDb(), 'expenses', expenseId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }

  await logActivity({
    groupId: params.group.id,
    memberIds: params.group.memberIds,
    actorId: params.actor.uid,
    actorName: params.actor.name,
    type: 'expense_created',
    summary: `Recorded "${clampString(params.title, 80)}" (${params.group.currency} ${(params.amountMinor / 100).toFixed(2)})`,
    relatedId: expenseId,
  });

  return expenseId;
}

export async function deleteExpense(params: {
  expense: Expense;
  group: Group;
  actor: UserProfile;
}): Promise<void> {
  const path = `expenses/${params.expense.id}`;
  try {
    await deleteDoc(doc(requireDb(), 'expenses', params.expense.id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }

  await logActivity({
    groupId: params.group.id,
    memberIds: params.group.memberIds,
    actorId: params.actor.uid,
    actorName: params.actor.name,
    type: 'expense_deleted',
    summary: `Deleted expense "${clampString(params.expense.title, 80)}"`,
    relatedId: params.expense.id,
  });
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
  const settlementId = generateId('stl');
  const path = `settlements/${settlementId}`;
  const dateStr = params.settledDate || getTodayIsoDate();

  try {
    await setDoc(doc(requireDb(), 'settlements', settlementId), {
      id: settlementId,
      groupId: params.group.id,
      memberIds: params.group.memberIds,
      fromUserId: params.fromUserId,
      toUserId: params.toUserId,
      amountMinor: Math.trunc(params.amountMinor),
      currency: params.group.currency,
      status: params.status,
      note: clampString(params.note, MAX_NOTE_LENGTH),
      settledDate: dateStr,
      recordedBy: params.actor.uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }

  const fromName = params.group.members[params.fromUserId]?.name || 'Member';
  const toName = params.group.members[params.toUserId]?.name || 'Member';
  await logActivity({
    groupId: params.group.id,
    memberIds: params.group.memberIds,
    actorId: params.actor.uid,
    actorName: params.actor.name,
    type: params.status === 'paid' ? 'settlement_marked_paid' : 'settlement_recorded',
    summary:
      params.status === 'paid'
        ? `Marked settlement paid: ${fromName} -> ${toName} (${params.group.currency} ${(params.amountMinor / 100).toFixed(2)})`
        : `Recorded pending settlement: ${fromName} -> ${toName} (${params.group.currency} ${(params.amountMinor / 100).toFixed(2)})`,
    relatedId: settlementId,
  });

  return settlementId;
}

export async function markSettlementAsPaid(params: {
  settlement: Settlement;
  group: Group;
  note?: string;
  actor: UserProfile;
}): Promise<void> {
  const path = `settlements/${params.settlement.id}`;
  try {
    await updateDoc(doc(requireDb(), 'settlements', params.settlement.id), {
      status: 'paid',
      settledDate: getTodayIsoDate(),
      note: clampString(params.note ?? params.settlement.note, MAX_NOTE_LENGTH),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }

  const fromName = params.group.members[params.settlement.fromUserId]?.name || 'Member';
  const toName = params.group.members[params.settlement.toUserId]?.name || 'Member';
  await logActivity({
    groupId: params.group.id,
    memberIds: params.group.memberIds,
    actorId: params.actor.uid,
    actorName: params.actor.name,
    type: 'settlement_marked_paid',
    summary: `Confirmed settlement paid: ${fromName} -> ${toName} (${params.group.currency} ${(params.settlement.amountMinor / 100).toFixed(2)})`,
    relatedId: params.settlement.id,
  });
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
      handleFirestoreError(error, OperationType.LIST, 'groups');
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
      handleFirestoreError(error, OperationType.LIST, 'expenses');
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
      handleFirestoreError(error, OperationType.LIST, 'settlements');
    }
  );
}

export function subscribeUserActivities(
  uid: string,
  onData: (activities: Activity[]) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const q = query(
    collection(requireDb(), 'activities'),
    where('memberIds', 'array-contains', uid),
    orderBy('createdAt', 'desc')
  );
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs.map((d) => d.data() as Activity);
      onData(items);
    },
    (error) => {
      // Fallback if composite index is still building or missing
      if (error instanceof Error && error.message.includes('index')) {
        const fallbackQ = query(
          collection(requireDb(), 'activities'),
          where('memberIds', 'array-contains', uid)
        );
        return onSnapshot(
          fallbackQ,
          (snap) => {
            const items = snap.docs.map((d) => d.data() as Activity);
            items.sort((a, b) => {
              const ta = a.createdAt?.toMillis?.() ?? 0;
              const tb = b.createdAt?.toMillis?.() ?? 0;
              return tb - ta;
            });
            onData(items);
          },
          (err2) => {
            if (onError) onError(err2);
            handleFirestoreError(err2, OperationType.LIST, 'activities');
          }
        );
      }
      if (onError) onError(error);
      handleFirestoreError(error, OperationType.LIST, 'activities');
    }
  );
}

export function subscribeExpenseById(
  expenseId: string,
  onData: (expense: Expense | null) => void
): Unsubscribe {
  return onSnapshot(
    doc(requireDb(), 'expenses', expenseId),
    (snap) => {
      onData(snap.exists() ? (snap.data() as Expense) : null);
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, `expenses/${expenseId}`);
    }
  );
}
