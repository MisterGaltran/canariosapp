import { ref as storageRef, uploadBytes, getDownloadURL, deleteObject } from 'firebase/storage';
import uuid from 'react-native-uuid';
import { storage } from '../config/firebase';
import { ID } from '../types/common';

export interface UploadPhotoParams {
  ownerUid: ID;
  birdId: ID;
  localUri: string;
}

/**
 * Faz upload de uma imagem local (file:// URI do image-picker) para o Firebase
 * Storage e devolve a URL pública. Compressão e resize devem ser feitos no
 * picker (quality < 1 + allowsEditing).
 */
export async function uploadBirdPhoto(params: UploadPhotoParams): Promise<string> {
  const resp = await fetch(params.localUri);
  const blob = await resp.blob();
  const filename = `${uuid.v4()}.jpg`;
  const path = `users/${params.ownerUid}/birds/${params.birdId}/${filename}`;
  const ref = storageRef(storage, path);
  await uploadBytes(ref, blob, { contentType: blob.type || 'image/jpeg' });
  return await getDownloadURL(ref);
}

/**
 * Tenta deletar uma foto no Storage pelo seu download URL. Silencioso se falhar
 * (arquivo já removido, permissões, etc.).
 */
export interface UploadMedicalPhotoParams {
  ownerUid: ID;
  localUri: string;
}

/**
 * Upload de anexo médico. Como a foto é enviada antes do registro existir
 * (durante o preenchimento do formulário), o path não depende do recordId.
 */
export async function uploadMedicalPhoto(params: UploadMedicalPhotoParams): Promise<string> {
  const resp = await fetch(params.localUri);
  const blob = await resp.blob();
  const filename = `${uuid.v4()}.jpg`;
  const path = `users/${params.ownerUid}/medical/${filename}`;
  const ref = storageRef(storage, path);
  await uploadBytes(ref, blob, { contentType: blob.type || 'image/jpeg' });
  return await getDownloadURL(ref);
}

export async function deletePhotoByUrl(url: string): Promise<void> {
  try {
    // storageRef aceita tanto path como gs:// quanto https URL
    const ref = storageRef(storage, url);
    await deleteObject(ref);
  } catch {
    // ignorado
  }
}
