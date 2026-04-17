import React, { useState } from 'react';
import { View, StyleSheet, Image, ScrollView, Alert } from 'react-native';
import { Text, Button, IconButton, ActivityIndicator, useTheme } from 'react-native-paper';
import * as ImagePicker from 'expo-image-picker';
import { uploadBirdPhoto, deletePhotoByUrl } from '../services/photosService';
import { updateBird } from '../services/birdsService';
import { useAuth } from '../contexts/AuthContext';
import { Bird } from '../types/bird';

interface Props {
  bird: Bird;
}

export function PhotoGallery({ bird }: Props) {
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
      Alert.alert('Permissão necessária', 'Autorize o acesso para adicionar fotos.');
      return;
    }

    const result =
      from === 'camera'
        ? await ImagePicker.launchCameraAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            quality: 0.6,
            allowsEditing: true,
            aspect: [1, 1],
          })
        : await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            quality: 0.6,
            allowsEditing: true,
            aspect: [1, 1],
          });

    if (result.canceled || !result.assets?.[0]) return;

    setUploading(true);
    try {
      const url = await uploadBirdPhoto({
        ownerUid: user.uid,
        birdId: bird.id,
        localUri: result.assets[0].uri,
      });
      await updateBird(bird.id, { photoUrls: [...bird.photoUrls, url] });
    } catch (e: any) {
      Alert.alert('Falha ao enviar', e?.message ?? 'Tente novamente.');
    } finally {
      setUploading(false);
    }
  }

  async function handleRemove(url: string) {
    Alert.alert('Remover foto?', '', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Remover',
        style: 'destructive',
        onPress: async () => {
          const next = bird.photoUrls.filter((u) => u !== url);
          await updateBird(bird.id, { photoUrls: next });
          await deletePhotoByUrl(url);
        },
      },
    ]);
  }

  return (
    <View>
      {bird.photoUrls.length > 0 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.scroll}>
          {bird.photoUrls.map((url) => (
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
          style={{ flex: 1 }}
        >
          Câmera
        </Button>
        <Button
          mode="outlined"
          icon="image"
          onPress={() => handlePick('library')}
          disabled={uploading}
          style={{ flex: 1 }}
        >
          Galeria
        </Button>
      </View>

      {uploading && (
        <View style={styles.uploading}>
          <ActivityIndicator size="small" color={theme.colors.primary} />
          <Text variant="bodySmall" style={{ marginLeft: 8, color: '#666' }}>
            Enviando foto…
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: { marginBottom: 12 },
  photoContainer: { marginRight: 8, position: 'relative' },
  photo: { width: 120, height: 120, borderRadius: 12, backgroundColor: '#EFEADA' },
  removeBtn: { position: 'absolute', top: -4, right: -4, margin: 0 },
  actions: { flexDirection: 'row', gap: 10 },
  uploading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: 8 },
});
