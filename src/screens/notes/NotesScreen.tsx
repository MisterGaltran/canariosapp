import React, { useMemo, useState } from 'react';
import { View, StyleSheet, FlatList, Alert } from 'react-native';
import {
  Text,
  Card,
  Button,
  useTheme,
  ActivityIndicator,
  IconButton,
  Searchbar,
  Chip,
} from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../navigation/types';
import { useNotes } from '../../contexts/NotesContext';
import { Note } from '../../types/note';
import { deleteNote } from '../../services/notesService';
import { formatBR } from '../../utils/dates';

type Nav = NativeStackNavigationProp<RootStackParamList>;

export function NotesScreen() {
  const nav = useNavigation<Nav>();
  const theme = useTheme();
  const { notes, loading } = useNotes();
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return notes;
    return notes.filter((n) => {
      const hay = [n.title, n.body, ...(n.tags ?? [])].join(' ').toLowerCase();
      return hay.includes(term);
    });
  }, [notes, search]);

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  if (notes.length === 0) {
    return (
      <SafeAreaView style={styles.empty}>
        <Text style={{ fontSize: 64, marginBottom: 16 }}>📓</Text>
        <Text variant="headlineSmall" style={styles.emptyTitle}>
          Diário vazio
        </Text>
        <Text variant="bodyLarge" style={styles.emptyText}>
          Anote observações do criadouro: muda de penas, comportamentos, clima, experimentos.
          As anotações viram um histórico valioso.
        </Text>
        <Button
          mode="contained"
          icon="plus"
          onPress={() => nav.navigate('NoteCreate')}
          contentStyle={{ paddingVertical: 8 }}
        >
          Nova anotação
        </Button>
      </SafeAreaView>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <View style={styles.filtersWrap}>
        <Searchbar
          placeholder="Buscar no diário…"
          value={search}
          onChangeText={setSearch}
          inputStyle={{ fontSize: 14 }}
        />
        <Text variant="bodySmall" style={{ color: '#666', marginTop: 6 }}>
          {filtered.length} de {notes.length}
        </Text>
      </View>

      <FlatList
        contentContainerStyle={{ padding: 16, paddingTop: 0, paddingBottom: 96 }}
        data={filtered}
        keyExtractor={(n) => n.id}
        ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
        ListEmptyComponent={
          <Card mode="outlined">
            <Card.Content>
              <Text variant="bodyMedium" style={{ textAlign: 'center', color: '#666' }}>
                Nenhuma anotação bate com a busca.
              </Text>
            </Card.Content>
          </Card>
        }
        renderItem={({ item }) => <NoteCard note={item} />}
      />

      <Button
        mode="contained"
        icon="plus"
        onPress={() => nav.navigate('NoteCreate')}
        style={styles.fab}
        contentStyle={{ paddingVertical: 8 }}
      >
        Nova anotação
      </Button>
    </View>
  );
}

function NoteCard({ note }: { note: Note }) {
  const nav = useNavigation<Nav>();

  function handleDelete() {
    Alert.alert('Remover anotação?', note.title, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Remover',
        style: 'destructive',
        onPress: () => deleteNote(note.id),
      },
    ]);
  }

  return (
    <Card mode="elevated" onPress={() => nav.navigate('NoteEdit', { noteId: note.id })}>
      <Card.Content>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <View style={{ flex: 1 }}>
            <Text variant="labelSmall" style={{ color: '#666' }}>{formatBR(note.date)}</Text>
            <Text variant="titleSmall" style={{ fontWeight: '700' }}>{note.title}</Text>
          </View>
          <IconButton icon="delete-outline" onPress={handleDelete} />
        </View>
        <Text variant="bodyMedium" numberOfLines={3} style={{ color: '#333', marginTop: 4 }}>
          {note.body}
        </Text>
        {note.tags && note.tags.length > 0 && (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
            {note.tags.map((t) => (
              <Chip key={t} compact mode="outlined">{t}</Chip>
            ))}
          </View>
        )}
      </Card.Content>
    </Card>
  );
}

const styles = StyleSheet.create({
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  empty: { flex: 1, padding: 32, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFBF0' },
  emptyTitle: { fontWeight: '700', marginBottom: 12, textAlign: 'center' },
  emptyText: { textAlign: 'center', color: '#555', marginBottom: 24 },
  fab: { position: 'absolute', bottom: 16, left: 16, right: 16 },
  filtersWrap: { padding: 16, paddingBottom: 8 },
});
