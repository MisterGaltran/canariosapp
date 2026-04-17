import React, { useState } from 'react';
import { View, StyleSheet, Image, ScrollView, Alert } from 'react-native';
import { Text, Button, IconButton, ActivityIndicator, useTheme } from 'react-native-paper';
import * as ImagePicker from 'expo-image-picker';
import { uploadMedicalPhoto, deletePhotoByUrl } from '../services/photosService';
import { useAuth } from '../contexts/AuthContext';

interface Props {
  urls: string[];
  onChange: (next: string[]) => void;
}

/**
 * Seletor de anexos para ocorrência médica. Cada foto escolhida é enviada
 * imediatamente ao Storage e o URL vai para a lista. Excluir também remove
 * do Storage (as fotos não "viajam" junto do documento porque o registro
 * ainda não existe).
 */
export function MedicalPhotoPicker({ urls, onChange }: Props) {
  const theme = useTheme();
  const { user } = useAuth();
  const [uploading, setUploading] = useState(false);

  async function handlePick(from: 'camera' | 'library') {
    if (!user) return;

    const perm =
      from === 'camera'
        ? await ImagePicker.requestCameraPermissionsAsync()
        : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Permissão necessária', 'Autorize o acesso para anexar fotos.');
      return;
    }

    const result =
      from === 'camera'
        ? await ImagePicker.launchCameraAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            quality: 0.6,
            allowsEditing: true,
          })
        : await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            quality: 0.6,
            allowsEditing: true,
          });

    if (result.canceled || !result.assets?.[0]) return;

    setUploading(true);
    try {
      const url = await uploadMedicalPhoto({
        ownerUid: user.uid,
        localUri: result.assets[0].uri,
      });
      onChange([...urls, url]);
    } catch (e: any) {
      Alert.alert('Falha ao enviar', e?.message ?? 'Tente novamente.');
    } finally {
      setUploading(false);
    }
  }

  async function handleRemove(url: string) {
    onChange(urls.filter((u) => u !== url));
    await deletePhotoByUrl(url);
  }

  return (
    <View>
      {urls.length > 0 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.scroll}>
          {urls.map((url) => (
            <View key={url} style={styles.photoContainer}>
              <Image source={{ uri: url }} style={styles.photo} />
              <IconButton
                icon="close-circle"
                size={20}
                iconColor="#fff"
                containerColor="rgba(0,0,0,0.5)"
                onPress={() => handleRemove(url)}
                style={styles.removeBtn}
              />
            </View>
          ))}
        </ScrollView>
      )}

      <View style={styles.actions}>
        <Button
          mode="outlined"
          icon="camera"
          onPress={() => handlePick('camera')}
          disabled={uploading}
          compact
          style={{ flex: 1 }}
        >
          Câmera
        </Button>
        <Button
          mode="outlined"
          icon="image"
          onPress={() => handlePick('library')}
          disabled={uploading}
          compact
          style={{ flex: 1 }}
        >
          Galeria
        </Button>
      </View>

      {uploading && (
        <View style={styles.uploading}>
          <ActivityIndicator size="small" color={theme.colors.primary} />
          <Text variant="bodySmall" style={{ marginLeft: 8, color: '#666' }}>
            Enviando anexo…
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: { marginBottom: 8 },
  photoContainer: { marginRight: 8, position: 'relative' },
  photo: { width: 90, height: 90, borderRadius: 10, backgroundColor: '#EFEADA' },
  removeBtn: { position: 'absolute', top: -4, right: -4, margin: 0 },
  actions: { flexDirection: 'row', gap: 10 },
  uploading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: 8 },
});
