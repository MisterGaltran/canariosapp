import React, { useEffect, useRef, useState } from 'react';
import { View, StyleSheet, Alert } from 'react-native';
import { Text, Button, ActivityIndicator, useTheme } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../navigation/types';
import { DEEP_LINK_PREFIX } from '../../components/BirdQRCode';
import { useBirds } from '../../contexts/BirdsContext';

type Nav = NativeStackNavigationProp<RootStackParamList>;

/**
 * Scanner de QR que aceita o deep link canariosapp://bird/{id}.
 * Se a ave existe no plantel do usuário, navega ao detalhe.
 * Se o QR é de outro criador, mostra aviso — o ID pertence a outro banco.
 */
export function QRScannerScreen() {
  const nav = useNavigation<Nav>();
  const theme = useTheme();
  const [permission, requestPermission] = useCameraPermissions();
  const { birdsById } = useBirds();
  const [scanned, setScanned] = useState(false);
  const lastCode = useRef<string | null>(null);

  useEffect(() => {
    if (permission && !permission.granted && permission.canAskAgain) {
      requestPermission();
    }
  }, [permission, requestPermission]);

  function handleBarcode({ data }: { data: string }) {
    if (scanned || data === lastCode.current) return;
    lastCode.current = data;
    setScanned(true);

    if (!data.startsWith(DEEP_LINK_PREFIX)) {
      Alert.alert(
        'QR não reconhecido',
        'Este código não é de uma anilha do app Canários.',
        [{ text: 'OK', onPress: () => setScanned(false) }],
      );
      return;
    }

    const birdId = data.slice(DEEP_LINK_PREFIX.length);
    const bird = birdsById.get(birdId);
    if (!bird) {
      Alert.alert(
        'Ave de outro criador',
        'Esta anilha não está no seu plantel. O QR aponta para uma ave cadastrada em outra conta.',
        [{ text: 'OK', onPress: () => setScanned(false) }],
      );
      return;
    }

    nav.replace('BirdDetail', { birdId });
  }

  if (!permission) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <SafeAreaView style={styles.centered}>
        <Text style={{ fontSize: 48, marginBottom: 12 }}>📷</Text>
        <Text variant="titleMedium" style={{ fontWeight: '700', textAlign: 'center', marginBottom: 8 }}>
          Acesso à câmera necessário
        </Text>
        <Text variant="bodyMedium" style={{ textAlign: 'center', color: '#666', marginBottom: 24 }}>
          Autorize o acesso para escanear o QR das anilhas.
        </Text>
        <Button mode="contained" onPress={requestPermission}>
          Autorizar câmera
        </Button>
        <Button mode="text" onPress={() => nav.goBack()} style={{ marginTop: 8 }}>
          Voltar
        </Button>
      </SafeAreaView>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: '#000' }}>
      <CameraView
        style={{ flex: 1 }}
        facing="back"
        barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
        onBarcodeScanned={scanned ? undefined : handleBarcode}
      />
      <View style={styles.overlay} pointerEvents="none">
        <View style={styles.aim} />
        <Text variant="bodyMedium" style={styles.hint}>
          Aponte para o QR da anilha
        </Text>
      </View>
      <View style={styles.footer}>
        <Button
          mode="contained"
          onPress={() => nav.goBack()}
          buttonColor={theme.colors.surface}
          textColor={theme.colors.onSurface}
          icon="close"
        >
          Cancelar
        </Button>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, backgroundColor: '#FFFBF0' },
  overlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  aim: {
    width: 240,
    height: 240,
    borderWidth: 3,
    borderColor: '#FFE8A3',
    borderRadius: 16,
    backgroundColor: 'transparent',
  },
  hint: { color: '#fff', marginTop: 20, textShadowColor: '#000', textShadowRadius: 3 },
  footer: { position: 'absolute', bottom: 32, left: 24, right: 24 },
});
