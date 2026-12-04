import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import {
  getFirestore,
  setLogLevel,
  doc,
  getDoc,
  collection,
  addDoc,
  serverTimestamp,
} from 'firebase/firestore/lite';

setLogLevel('error');

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const configPath = path.join(__dirname, 'firebase-applet-config.json');
const firebaseConfig = JSON.parse(fs.readFileSync(configPath, 'utf-8'));

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

export const OperationType = {
  CREATE: 'create',
  UPDATE: 'update',
  DELETE: 'delete',
  LIST: 'list',
  GET: 'get',
  WRITE: 'write',
};

export function handleFirestoreError(error, operationType, pathName) {
  const errInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid ?? null,
      email: auth.currentUser?.email ?? null,
      emailVerified: auth.currentUser?.emailVerified ?? null,
      isAnonymous: auth.currentUser?.isAnonymous ?? null,
      tenantId: auth.currentUser?.tenantId ?? null,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path: pathName,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testConnection() {
  try {
    await getDoc(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
      throw error;
    }
  }
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateContactPayload(payload) {
  if (!payload || typeof payload !== 'object') {
    return { valid: false, error: 'Invalid request body.' };
  }

  const name = typeof payload.name === 'string' ? payload.name.trim() : '';
  const email = typeof payload.email === 'string' ? payload.email.trim() : '';
  const subject = typeof payload.subject === 'string' ? payload.subject.trim() : '';
  const message = typeof payload.message === 'string' ? payload.message.trim() : '';

  if (name.length < 1 || name.length > 120) {
    return { valid: false, error: 'Full Name must be between 1 and 120 characters.' };
  }
  if (email.length < 3 || email.length > 254 || !EMAIL_PATTERN.test(email)) {
    return { valid: false, error: 'Please provide a valid Email Address.' };
  }
  if (subject.length < 1 || subject.length > 200) {
    return { valid: false, error: 'Subject must be between 1 and 200 characters.' };
  }
  if (message.length < 1 || message.length > 5000) {
    return { valid: false, error: 'Message must be between 1 and 5000 characters.' };
  }

  return {
    valid: true,
    data: { name, email, subject, message },
  };
}

export async function saveContactMessage(payload) {
  const validation = validateContactPayload(payload);
  if (!validation.valid) {
    const validationErr = new Error(validation.error);
    validationErr.statusCode = 400;
    throw validationErr;
  }

  const pathForCreate = 'contact_messages';
  try {
    const docRef = await addDoc(collection(db, pathForCreate), {
      name: validation.data.name,
      email: validation.data.email,
      subject: validation.data.subject,
      message: validation.data.message,
      createdAt: serverTimestamp(),
    });
    return {
      id: docRef.id,
      name: validation.data.name,
      email: validation.data.email,
      subject: validation.data.subject,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, pathForCreate);
  }
}
