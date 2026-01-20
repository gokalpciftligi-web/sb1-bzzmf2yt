import { useState, useEffect } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  TextInput,
  Modal,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Plus, X } from 'lucide-react-native';
import { supabase } from '@/lib/supabase';
import { useLanguage } from '@/contexts/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';

interface Paddock {
  id: string;
  name: string;
  area_size: number;
  capacity: number;
  status: string;
  notes: string;
}

export default function PaddocksScreen() {
  const [paddocks, setPaddocks] = useState<Paddock[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingPaddock, setEditingPaddock] = useState<Paddock | null>(null);
  const [name, setName] = useState('');
  const [areaSize, setAreaSize] = useState('');
  const [capacity, setCapacity] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const { t } = useLanguage();
  const { user } = useAuth();

  useEffect(() => {
    loadPaddocks();
  }, []);

  const loadPaddocks = async () => {
    const { data } = await supabase
      .from('paddocks')
      .select('*')
      .eq('user_id', user?.id)
      .order('created_at', { ascending: false });

    if (data) setPaddocks(data);
    setLoading(false);
  };

  const openAddModal = () => {
    setEditingPaddock(null);
    setName('');
    setAreaSize('');
    setCapacity('');
    setNotes('');
    setShowModal(true);
  };

  const openEditModal = (paddock: Paddock) => {
    setEditingPaddock(paddock);
    setName(paddock.name);
    setAreaSize(paddock.area_size.toString());
    setCapacity(paddock.capacity.toString());
    setNotes(paddock.notes);
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!name) {
      Alert.alert('Error', 'Please enter paddock name');
      return;
    }

    setSaving(true);

    const paddockData = {
      user_id: user?.id,
      name,
      area_size: parseFloat(areaSize) || 0,
      capacity: parseInt(capacity) || 0,
      notes,
      status: 'active',
    };

    if (editingPaddock) {
      const { error } = await supabase
        .from('paddocks')
        .update(paddockData)
        .eq('id', editingPaddock.id);

      if (!error) {
        setShowModal(false);
        loadPaddocks();
      }
    } else {
      const { error } = await supabase.from('paddocks').insert([paddockData]);

      if (!error) {
        setShowModal(false);
        loadPaddocks();
      }
    }

    setSaving(false);
  };

  const handleDelete = (paddock: Paddock) => {
    Alert.alert(t('delete'), 'Are you sure you want to delete this paddock?', [
      { text: t('cancel'), style: 'cancel' },
      {
        text: t('delete'),
        style: 'destructive',
        onPress: async () => {
          await supabase.from('paddocks').delete().eq('id', paddock.id);
          loadPaddocks();
        },
      },
    ]);
  };

  const renderPaddock = ({ item }: { item: Paddock }) => (
    <TouchableOpacity style={styles.card} onPress={() => openEditModal(item)} onLongPress={() => handleDelete(item)}>
      <View style={styles.cardHeader}>
        <Text style={styles.paddockName}>{item.name}</Text>
        <Text style={styles.status}>{t(item.status)}</Text>
      </View>
      <Text style={styles.detail}>
        {t('areaSize')}: {item.area_size} m²
      </Text>
      <Text style={styles.detail}>
        {t('capacity')}: {item.capacity}
      </Text>
      {item.notes ? <Text style={styles.notes}>{item.notes}</Text> : null}
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#2c5f2d" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>{t('paddocks')}</Text>
        <TouchableOpacity style={styles.addButton} onPress={openAddModal}>
          <Plus size={24} color="#fff" />
        </TouchableOpacity>
      </View>

      <FlatList
        data={paddocks}
        keyExtractor={(item) => item.id}
        renderItem={renderPaddock}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>{t('noData')}</Text>
          </View>
        }
      />

      <Modal visible={showModal} animationType="slide" transparent={true}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {editingPaddock ? t('edit') : t('addPaddock')}
              </Text>
              <TouchableOpacity onPress={() => setShowModal(false)}>
                <X size={24} color="#333" />
              </TouchableOpacity>
            </View>

            <TextInput
              style={styles.input}
              value={name}
              onChangeText={setName}
              placeholder={t('paddockName')}
            />

            <TextInput
              style={styles.input}
              value={areaSize}
              onChangeText={setAreaSize}
              placeholder={t('areaSize')}
              keyboardType="numeric"
            />

            <TextInput
              style={styles.input}
              value={capacity}
              onChangeText={setCapacity}
              placeholder={t('capacity')}
              keyboardType="numeric"
            />

            <TextInput
              style={[styles.input, styles.textArea]}
              value={notes}
              onChangeText={setNotes}
              placeholder={t('notes')}
              multiline
              numberOfLines={3}
            />

            <TouchableOpacity
              style={[styles.saveButton, saving && styles.saveButtonDisabled]}
              onPress={handleSave}
              disabled={saving}
            >
              {saving ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.saveButtonText}>{t('save')}</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    paddingTop: 60,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
  },
  addButton: {
    backgroundColor: '#2c5f2d',
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  list: {
    padding: 16,
  },
  card: {
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 8,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  paddockName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  status: {
    fontSize: 12,
    color: '#2c5f2d',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    backgroundColor: '#e8f5e9',
  },
  detail: {
    fontSize: 14,
    color: '#666',
    marginTop: 4,
  },
  notes: {
    fontSize: 14,
    color: '#666',
    marginTop: 8,
    fontStyle: 'italic',
  },
  emptyContainer: {
    padding: 32,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 16,
    color: '#999',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
  },
  input: {
    backgroundColor: '#f5f5f5',
    padding: 12,
    borderRadius: 8,
    fontSize: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#ddd',
  },
  textArea: {
    height: 80,
    textAlignVertical: 'top',
  },
  saveButton: {
    backgroundColor: '#2c5f2d',
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 12,
  },
  saveButtonDisabled: {
    backgroundColor: '#97bc62',
  },
  saveButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});
