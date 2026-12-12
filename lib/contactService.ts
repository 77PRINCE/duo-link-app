'use client';

import {
  collection,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';

export type ContactTopic = 'support' | 'custom-domain' | 'partnership' | 'feedback';

export interface ContactMessageRecord {
  id: string;
  ticketId: string;
  ownerId: string;
  senderName: string;
  topic: ContactTopic;
  message: string;
  status: 'received';
  createdAtMs: number;
}

export async function saveContactMessageToFirestore(params: {
  ticketId: string;
  ownerId: string;
  senderName: string;
  topic: ContactTopic;
  message: string;
}): Promise<ContactMessageRecord> {
  const messageId = `msg_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const docPath = `contactMessages/${messageId}`;

  const safeName = params.senderName.trim().slice(0, 80) || 'Studio Creator';
  const safeMessage = params.message.trim().slice(0, 1500);
  const safeTicket = params.ticketId.trim().toUpperCase().slice(0, 24);

  try {
    await setDoc(doc(db, 'contactMessages', messageId), {
      ticketId: safeTicket,
      ownerId: params.ownerId,
      senderName: safeName,
      topic: params.topic,
      message: safeMessage,
      status: 'received',
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, docPath);
  }

  return {
    id: messageId,
    ticketId: safeTicket,
    ownerId: params.ownerId,
    senderName: safeName,
    topic: params.topic,
    message: safeMessage,
    status: 'received',
    createdAtMs: Date.now(),
  };
}

export async function getUserContactMessages(uid: string): Promise<ContactMessageRecord[]> {
  const colPath = 'contactMessages';
  try {
    const q = query(
      collection(db, colPath),
      where('ownerId', '==', uid),
      limit(20)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        const ts = data.createdAt instanceof Timestamp ? data.createdAt.toMillis() : Date.now();
        return {
          id: d.id,
          ticketId: typeof data.ticketId === 'string' ? data.ticketId : d.id,
          ownerId: typeof data.ownerId === 'string' ? data.ownerId : uid,
          senderName: typeof data.senderName === 'string' ? data.senderName : 'Studio Creator',
          topic: (['support', 'custom-domain', 'partnership', 'feedback'].includes(
            String(data.topic)
          )
            ? data.topic
            : 'support') as ContactTopic,
          message: typeof data.message === 'string' ? data.message : '',
          status: 'received' as const,
          createdAtMs: ts,
        };
      })
      .sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, colPath);
  }
}
