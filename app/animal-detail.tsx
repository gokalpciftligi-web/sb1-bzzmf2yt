import { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  TextInput,
  Modal,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { X, Camera, Plus, Trash2 } from 'lucide-react-native';
import { supabase } from '@/lib/supabase';
import { useLanguage } from '@/contexts/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import BarcodeScanner from '@/components/BarcodeScanner';
import DatePicker from '@/components/DatePicker';

interface Animal {
  id: string;
  name: string;
  tag_number: string;
  birth_date: string;
  gender: string;
  status: string;
  notes: string;
  breeds?: { name: string };
  mother?: { name: string };
  father?: { name: string };
}

interface WeightRecord {
  id: string;
  weight: number;
  unit: string;
  measured_at: string;
  notes: string;
}

interface Paddock {
  id: string;
  name: string;
}

interface PaddockAssignment {
  id: string;
  assigned_at: string;
  paddocks: { name: string };
}

export default function AnimalDetailScreen() {
  const { id } = useLocalSearchParams();
  const [animal, setAnimal] = useState<Animal | null>(null);
  const [weights, setWeights] = useState<WeightRecord[]>([]);
  const [paddockAssignments, setPaddockAssignments] = useState<PaddockAssignment[]>([]);
  const [paddocks, setPaddocks] = useState<Paddock[]>([]);
  const [loading, setLoading] = useState(true);
  const [showWeightModal, setShowWeightModal] = useState(false);
  const [showPaddockModal, setShowPaddockModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showScanner, setShowScanner] = useState(false);
  const [scanningFor, setScanningFor] = useState<'animal' | 'weight'>('animal');

  const [weight, setWeight] = useState('');
  const [weightDate, setWeightDate] = useState('');
  const [weightNotes, setWeightNotes] = useState('');
  const [selectedPaddock, setSelectedPaddock] = useState('');
  const [deletionReason, setDeletionReason] = useState('');
  const [deletionNotes, setDeletionNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const { t } = useLanguage();
  const { user } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (id) {
      loadAnimalData();
    }
  }, [id]);

  const loadAnimalData = async () => {
    setLoading(true);
    await Promise.all([
      loadAnimal(),
      loadWeights(),
      loadPaddockAssignments(),
      loadPaddocks(),
    ]);
    setLoading(false);
  };

  const loadAnimal = async () => {
    const { data } = await supabase
      .from('animals')
      .select('*, breeds(name), mother:mother_id(name), father:father_id(name)')
      .eq('id', id)
      .single();
    if (data) setAnimal(data);
  };

  const loadWeights = async () => {
    const { data } = await supabase
      .from('weight_records')
      .select('*')
      .eq('animal_id', id)
      .order('measured_at', { ascending: false });
    if (data) setWeights(data);
  };

  const loadPaddockAssignments = async () => {
    const { data } = await supabase
      .from('paddock_assignments')
      .select('*, paddocks(name)')
      .eq('animal_id', id)
      .is('removed_at', null)
      .order('assigned_at', { ascending: false });
    if (data) setPaddockAssignments(data);
  };

  const loadPaddocks = async () => {
    const { data } = await supabase
      .from('paddocks')
      .select('id, name')
      .eq('user_id', user?.id)
      .order('name');
    if (data) setPaddocks(data);
  };

  const handleBarcodeScan = (data: string) => {
    if (scanningFor === 'animal') {
      router.back();
    } else if (scanningFor === 'weight') {
      const found = animal?.tag_number === data;
      if (found) {
        setShowScanner(false);
        setShowWeightModal(true);
      } else {
        Alert.alert('Error', 'Scanned tag does not match this animal');
        setShowScanner(false);
      }
    }
  };

  const handleSaveWeight = async () => {
    if (!weight || !weightDate) {
      Alert.alert('Error', 'Please enter weight and date');
      return;
    }

    setSaving(true);
    const { error } = await supabase.from('weight_records').insert([
      {
        animal_id: id,
        weight: parseFloat(weight),
        unit: 'kg',
        measured_at: weightDate,
        notes: weightNotes,
      },
    ]);

    setSaving(false);
    if (!error) {
      setShowWeightModal(false);
      setWeight('');
      setWeightDate('');
      setWeightNotes('');
      loadWeights();
    }
  };

  const handleAssignPaddock = async () => {
    if (!selectedPaddock) {
      Alert.alert('Error', 'Please select a paddock');
      return;
    }

    // Remove current assignment if exists
    if (paddockAssignments.length > 0) {
      await supabase
        .from('paddock_assignments')
        .update({ removed_at: new Date().toISOString() })
        .eq('id', paddockAssignments[0].id);
    }

    setSaving(true);
    const { error } = await supabase.from('paddock_assignments').insert([
      {
        paddock_id: selectedPaddock,
        animal_id: id,
      },
    ]);

    setSaving(false);
    if (!error) {
      setShowPaddockModal(false);
      setSelectedPaddock('');
      loadPaddockAssignments();
    }
  };

  const openWeightScanner = () => {
    setScanningFor('weight');
    setShowScanner(true);
  };

  const handleDeleteAnimal = async () => {
    if (!deletionReason.trim()) {
      Alert.alert('Error', 'Please enter a reason for deletion');
      return;
    }

    setSaving(true);
    const { error } = await supabase
      .from('animals')
      .update({
        is_deleted: true,
        deletion_reason: deletionReason,
        deletion_notes: deletionNotes,
        deleted_at: new Date().toISOString(),
      })
      .eq('id', id);

    setSaving(false);
    if (!error) {
      Alert.alert('Success', 'Animal deleted successfully');
      router.back();
    } else {
      Alert.alert('Error', 'Failed to delete animal');
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#2c5f2d" />
      </View>
    );
  }

  if (!animal) {
    return (
      <View style={styles.container}>
        <Text>Animal not found</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>{animal.name}</Text>
        <View style={styles.headerButtons}>
          <TouchableOpacity onPress={() => setShowDeleteModal(true)} style={styles.deleteButton}>
            <Trash2 size={20} color="#d32f2f" />
          </TouchableOpacity>
          <TouchableOpacity onPress={() => router.back()}>
            <X size={24} color="#333" />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView style={styles.content}>
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Animal Information</Text>
          <View style={styles.infoCard}>
            <Text style={styles.infoLabel}>{t('tagNumber')}</Text>
            <Text style={styles.infoValue}>{animal.tag_number || '-'}</Text>

            <Text style={styles.infoLabel}>{t('breed')}</Text>
            <Text style={styles.infoValue}>{animal.breeds?.name || '-'}</Text>

            <Text style={styles.infoLabel}>{t('gender')}</Text>
            <Text style={styles.infoValue}>{t(animal.gender)}</Text>

            {animal.birth_date && (
              <>
                <Text style={styles.infoLabel}>{t('birthDate')}</Text>
                <Text style={styles.infoValue}>
                  {new Date(animal.birth_date).toLocaleDateString()}
                </Text>
              </>
            )}

            <Text style={styles.infoLabel}>{t('status')}</Text>
            <Text style={styles.infoValue}>{t(animal.status)}</Text>
          </View>
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Current Paddock</Text>
            <TouchableOpacity
              style={styles.smallButton}
              onPress={() => setShowPaddockModal(true)}
            >
              <Text style={styles.smallButtonText}>Change</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.infoCard}>
            <Text style={styles.infoValue}>
              {paddockAssignments[0]?.paddocks?.name || 'Not assigned'}
            </Text>
            {paddockAssignments[0] && (
              <Text style={styles.infoLabel}>
                Since: {new Date(paddockAssignments[0].assigned_at).toLocaleDateString()}
              </Text>
            )}
          </View>
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>{t('weight')} Records</Text>
            <TouchableOpacity style={styles.smallButton} onPress={openWeightScanner}>
              <Camera size={16} color="#fff" />
              <Text style={styles.smallButtonText}>Add</Text>
            </TouchableOpacity>
          </View>

          {weights.map((record) => (
            <View key={record.id} style={styles.weightCard}>
              <Text style={styles.weightValue}>
                {record.weight} {record.unit}
              </Text>
              <Text style={styles.weightDate}>
                {new Date(record.measured_at).toLocaleDateString()}
              </Text>
              {record.notes ? <Text style={styles.weightNotes}>{record.notes}</Text> : null}
            </View>
          ))}

          {weights.length === 0 && (
            <Text style={styles.emptyText}>No weight records yet</Text>
          )}
        </View>
      </ScrollView>

      <Modal visible={showWeightModal} animationType="slide" transparent={true}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{t('addWeight')}</Text>
              <TouchableOpacity onPress={() => setShowWeightModal(false)}>
                <X size={24} color="#333" />
              </TouchableOpacity>
            </View>

            <Text style={styles.label}>{t('weight')} (kg)</Text>
            <TextInput
              style={styles.input}
              value={weight}
              onChangeText={setWeight}
              placeholder="0.0"
              keyboardType="numeric"
            />

            <Text style={styles.label}>Date</Text>
            <DatePicker value={weightDate} onChange={setWeightDate} />

            <Text style={styles.label}>{t('notes')}</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              value={weightNotes}
              onChangeText={setWeightNotes}
              placeholder={t('notes')}
              multiline
              numberOfLines={3}
            />

            <TouchableOpacity
              style={[styles.saveButton, saving && styles.saveButtonDisabled]}
              onPress={handleSaveWeight}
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

      <Modal visible={showPaddockModal} animationType="slide" transparent={true}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Assign to Paddock</Text>
              <TouchableOpacity onPress={() => setShowPaddockModal(false)}>
                <X size={24} color="#333" />
              </TouchableOpacity>
            </View>

            <Text style={styles.label}>{t('paddocks')}</Text>
            <ScrollView style={styles.paddockList}>
              {paddocks.map((paddock) => (
                <TouchableOpacity
                  key={paddock.id}
                  style={[
                    styles.paddockOption,
                    selectedPaddock === paddock.id && styles.paddockOptionActive,
                  ]}
                  onPress={() => setSelectedPaddock(paddock.id)}
                >
                  <Text
                    style={[
                      styles.paddockOptionText,
                      selectedPaddock === paddock.id && styles.paddockOptionTextActive,
                    ]}
                  >
                    {paddock.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <TouchableOpacity
              style={[styles.saveButton, saving && styles.saveButtonDisabled]}
              onPress={handleAssignPaddock}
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

      <Modal visible={showDeleteModal} animationType="slide" transparent={true}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Delete Animal</Text>
              <TouchableOpacity onPress={() => setShowDeleteModal(false)}>
                <X size={24} color="#333" />
              </TouchableOpacity>
            </View>

            <Text style={styles.warningText}>
              This will mark the animal as deleted. You can specify a reason below.
            </Text>

            <Text style={styles.label}>Reason for Deletion *</Text>
            <View style={styles.reasonButtons}>
              <TouchableOpacity
                style={[styles.reasonButton, deletionReason === 'sold' && styles.reasonButtonActive]}
                onPress={() => setDeletionReason('sold')}
              >
                <Text style={[styles.reasonButtonText, deletionReason === 'sold' && styles.reasonButtonTextActive]}>
                  Sold
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.reasonButton, deletionReason === 'died' && styles.reasonButtonActive]}
                onPress={() => setDeletionReason('died')}
              >
                <Text style={[styles.reasonButtonText, deletionReason === 'died' && styles.reasonButtonTextActive]}>
                  Died
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.reasonButton, deletionReason === 'transferred' && styles.reasonButtonActive]}
                onPress={() => setDeletionReason('transferred')}
              >
                <Text style={[styles.reasonButtonText, deletionReason === 'transferred' && styles.reasonButtonTextActive]}>
                  Transferred
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.reasonButton, deletionReason === 'other' && styles.reasonButtonActive]}
                onPress={() => setDeletionReason('other')}
              >
                <Text style={[styles.reasonButtonText, deletionReason === 'other' && styles.reasonButtonTextActive]}>
                  Other
                </Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.label}>{t('notes')}</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              value={deletionNotes}
              onChangeText={setDeletionNotes}
              placeholder="Additional notes (optional)"
              multiline
              numberOfLines={4}
            />

            <TouchableOpacity
              style={[styles.deleteConfirmButton, saving && styles.saveButtonDisabled]}
              onPress={handleDeleteAnimal}
              disabled={saving}
            >
              {saving ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.saveButtonText}>Delete Animal</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <BarcodeScanner
        visible={showScanner}
        onClose={() => setShowScanner(false)}
        onScan={handleBarcodeScan}
      />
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
  headerButtons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  deleteButton: {
    padding: 4,
  },
  content: {
    flex: 1,
  },
  section: {
    padding: 16,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  smallButton: {
    backgroundColor: '#2c5f2d',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    gap: 4,
  },
  smallButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  infoCard: {
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  infoLabel: {
    fontSize: 12,
    color: '#666',
    marginTop: 8,
  },
  infoValue: {
    fontSize: 16,
    color: '#333',
    fontWeight: '500',
  },
  weightCard: {
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 8,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  weightValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#2c5f2d',
  },
  weightDate: {
    fontSize: 14,
    color: '#666',
    marginTop: 4,
  },
  weightNotes: {
    fontSize: 14,
    color: '#666',
    marginTop: 8,
    fontStyle: 'italic',
  },
  emptyText: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
    padding: 20,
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
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
    marginTop: 12,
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
  paddockList: {
    maxHeight: 300,
    marginBottom: 16,
  },
  paddockOption: {
    backgroundColor: '#f5f5f5',
    padding: 16,
    borderRadius: 8,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#ddd',
  },
  paddockOptionActive: {
    backgroundColor: '#2c5f2d',
    borderColor: '#2c5f2d',
  },
  paddockOptionText: {
    fontSize: 16,
    color: '#333',
  },
  paddockOptionTextActive: {
    color: '#fff',
    fontWeight: '600',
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
  warningText: {
    fontSize: 14,
    color: '#666',
    marginBottom: 16,
    lineHeight: 20,
  },
  reasonButtons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 16,
  },
  reasonButton: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ddd',
    backgroundColor: '#f5f5f5',
  },
  reasonButtonActive: {
    backgroundColor: '#d32f2f',
    borderColor: '#d32f2f',
  },
  reasonButtonText: {
    fontSize: 14,
    color: '#333',
  },
  reasonButtonTextActive: {
    color: '#fff',
    fontWeight: '600',
  },
  deleteConfirmButton: {
    backgroundColor: '#d32f2f',
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 12,
  },
});
