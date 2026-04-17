import React, { useState } from 'react';
import { View, StyleSheet, KeyboardAvoidingView, Platform } from 'react-native';
import { TextInput, Button, Text, Snackbar } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AuthStackParamList } from '../../navigation/types';
import { useAuth } from '../../contexts/AuthContext';

type Props = NativeStackScreenProps<AuthStackParamList, 'Login'>;

export function LoginScreen({ navigation }: Props) {
  const { signIn, sendPasswordReset } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  async function handleResetPassword() {
    if (!email.trim()) {
      setError('Digite seu e-mail acima primeiro.');
      return;
    }
    try {
      await sendPasswordReset(email);
      setInfo('Enviamos um e-mail com instruções para redefinir sua senha.');
    } catch (e: any) {
      setError(translateFirebaseError(e?.code) ?? 'Não foi possível enviar o e-mail.');
    }
  }

  async function handleLogin() {
    if (!email || !password) {
      setError('Preencha e-mail e senha.');
      return;
    }
    setLoading(true);
    try {
      await signIn(email, password);
    } catch (e: any) {
      setError(translateFirebaseError(e?.code) ?? 'Não foi possível entrar.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.container}
      >
        <Text variant="displaySmall" style={styles.title}>🐤 Canários</Text>
        <Text variant="bodyLarge" style={styles.subtitle}>
          Entre para gerenciar seu plantel
        </Text>

        <TextInput
          label="E-mail"
          value={email}
          onChangeText={setEmail}
          mode="outlined"
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          style={styles.input}
        />
        <TextInput
          label="Senha"
          value={password}
          onChangeText={setPassword}
          mode="outlined"
          secureTextEntry={!showPass}
          right={
            <TextInput.Icon
              icon={showPass ? 'eye-off' : 'eye'}
              onPress={() => setShowPass((s) => !s)}
            />
          }
          style={styles.input}
        />

        <Button
          mode="contained"
          onPress={handleLogin}
          loading={loading}
          disabled={loading}
          style={styles.primaryBtn}
          contentStyle={{ paddingVertical: 6 }}
        >
          Entrar
        </Button>

        <Button
          mode="text"
          onPress={handleResetPassword}
          style={{ marginTop: 4 }}
        >
          Esqueci minha senha
        </Button>
        <Button
          mode="text"
          onPress={() => navigation.navigate('Signup')}
          style={{ marginTop: 4 }}
        >
          Não tenho conta — criar agora
        </Button>
      </KeyboardAvoidingView>

      <Snackbar visible={!!error} onDismiss={() => setError(null)} duration={4000}>
        {error}
      </Snackbar>
      <Snackbar
        visible={!!info}
        onDismiss={() => setInfo(null)}
        duration={5000}
        style={{ backgroundColor: '#5B8C3E' }}
      >
        {info}
      </Snackbar>
    </SafeAreaView>
  );
}

function translateFirebaseError(code?: string): string | null {
  switch (code) {
    case 'auth/invalid-email':
      return 'E-mail inválido.';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'E-mail ou senha incorretos.';
    case 'auth/too-many-requests':
      return 'Muitas tentativas. Tente novamente em instantes.';
    case 'auth/missing-email':
      return 'Digite o e-mail para continuar.';
    case 'auth/network-request-failed':
      return 'Sem conexão com a internet.';
    default:
      return null;
  }
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#FFFBF0' },
  container: { flex: 1, padding: 24, justifyContent: 'center' },
  title: { textAlign: 'center', marginBottom: 8, fontWeight: '700' },
  subtitle: { textAlign: 'center', marginBottom: 32, color: '#555' },
  input: { marginBottom: 12 },
  primaryBtn: { marginTop: 8 },
});
