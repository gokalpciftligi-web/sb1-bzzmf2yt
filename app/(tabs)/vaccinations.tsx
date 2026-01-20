import { useState, useEffect } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  Modal,
  TextInput,
  ActivityIndicator,
  Alert,
  ScrollView,
} from 'react-native';
import { Plus, X, AlertCircle } from 'lucide-react-native';
import { supabase } from '@/lib/supabase';
import { useLanguage } from '@/contexts/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';

interface Vaccine {
  id: string;
  name: string;
  manufacturer: string;
  disease_target: string;
  interval_days: number;
}

interface VaccinationRecord {
  id: string;
  administered_at: string;
  next_due_date: string;
  animals: { name: string };
  vaccines: { name: string };
  paddocks?: { name: string };
}

interface Animal {
  id: string;
  name: string;
}

interface Paddock {
  id: string;
  name: string;
}

export default function VaccinationsScreen() {
  const [view, setView] = useState<'vaccines' | 'records' | 'upcoming'>('records');
  const [vaccines, setVaccines] = useState<Vaccine[]>([]);
  const [records, setRecords] = useState<VaccinationRecord[]>([]);
  const [upcomingVaccinations, setUpcomingVaccinations] = useState<VaccinationRecord[]>([]);
  const [animals, setAnimals] = useState<Animal[]>([]);
  const [paddocks, setPaddocks] = useState<Paddock[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [modalType, setModalType] = useState<'vaccine' | 'record'>('vaccine');

  const [vaccineName, setVaccineName] = useState('');
  const [manufacturer, setManufacturer] = useState('');
  const [diseaseTarget, setDiseaseTarget] = useState('');
  const [intervalDays, setIntervalDays] = useState('365');
  const [selectedAnimal, setSelectedAnimal] = useState('');
  const [selectedVaccine, setSelectedVaccine] = useState('');
  const [selectedPaddock, setSelectedPaddock] = useState('');
  const [saving, setSaving] = useState(false);

  const { t } = useLanguage();
  const { user } = useAuth();

  useEffect(() => {
    loadData();
  }, [view]);

  const loadData = async () => {
    setLoading(true);
    await Promise.all([
      loadVaccines(),
      loadRecords(),
      loadUpcoming(),
      loadAnimals(),
      loadPaddocks(),
    ]);
    setLoading(false);
  };

  const loadVaccines = async () => {
    const { data } = await supabase
      .from('vaccines')
      .select('*')
      .eq('user_id', user?.id)
      .order('name');
    if (data) setVaccines(data);
  };

  const loadRecords = async () => {
    const { data } = await supabase
      .from('vaccination_records')
      .select('*, animals(name), vaccines(name), paddocks(name)')
      .eq('user_id', user?.id)
      .order('administered_at', { ascending: false });
    if (data) setRecords(data);
  };

  const loadUpcoming = async () => {
    const today = new Date().toISOString().split('T')[0];
    const { data } = await supabase
      .from('vaccination_records')
      .select('*, animals(name), vaccines(name), paddocks(name)')
      .eq('user_id', user?.id)
      .gte('next_due_date', today)
      .order('next_due_date');
    if (data) setUpcomingVaccinations(data);
  };

  const loadAnimals = async () => {
    const { data } = await supabase
      .from('animals')
      .select('id, name')
      .eq('user_id', user?.id)
      .eq('status', 'active')
      .order('name');
    if (data) setAnimals(data);
  };

  const loadPaddocks = async () => {
    const { data } = await supabase
      .from('paddocks')
      .select('id, name')
      .eq('user_id', user?.id)
      .order('name');
    if (data) setPaddocks(data);
  };

  const openAddVaccineModal = () => {
    setModalType('vaccine');
    setVaccineName('');
    setManufacturer('');
    setDiseaseTarget('');
    setIntervalDays('365');
    setShowModal(true);
  };

  const openAddRecordModal = () => {
    setModalType('record');
    setSelectedAnimal('');
    setSelectedVaccine('');
    setSelectedPaddock('');
    setShowModal(true);
  };

  const handleSaveVaccine = async () => {
    if (!vaccineName) {
      Alert.alert('Error', 'Please enter vaccine name');
      return;
    }

    setSaving(true);
    const { error } = await supabase.from('vaccines').insert([
      {
        user_id: user?.id,
        name: vaccineName,
        manufacturer,
        disease_target: diseaseTarget,
        interval_days: parseInt(intervalDays) || 365,
      },
    ]);

    setSaving(false);
    if (!error) {
      setShowModal(false);
      loadVaccines();
    }
  };

  const handleSaveRecord = async () => {
    if (!selectedAnimal || !selectedVaccine) {
      Alert.alert('Error', 'Please select animal and vaccine');
      return;
    }

    const vaccine = vaccines.find((v) => v.id === selectedVaccine);
    const today = new Date();
    const nextDueDate = new Date(today);
    nextDueDate.setDate(nextDueDate.getDate() + (vaccine?.interval_days || 365));

    setSaving(true);
    const { error } = await supabase.from('vaccination_records').insert([
      {
        user_id: user?.id,
        animal_id: selectedAnimal,
        vaccine_id: selectedVaccine,
        paddock_id: selectedPaddock || null,
        administered_at: today.toISOString(),
        next_due_date: nextDueDate.toISOString().split('T')[0],
      },
    ]);

    setSaving(false);
    if (!error) {
      setShowModal(false);
      loadRecords();
      loadUpcoming();
      Alert.alert('Success', 'Vaccination recorded successfully');
    }
  };

  const handleSave = () => {
    if (modalType === 'vaccine') return handleSaveVaccine();
    if (modalType === 'record') return handleSaveRecord();
  };

  const renderVaccine = ({ item }: { item: Vaccine }) => (
    <View style={styles.card}>
      <Text style={styles.itemName}>{item.name}</Text>
      {item.manufacturer ? (
        <Text style={styles.itemDesc}>{t('manufacturer')}: {item.manufacturer}</Text>
      ) : null}
      {item.disease_target ? (
        <Text style={styles.itemDesc}>{t('diseaseTarget')}: {item.disease_target}</Text>
      ) : null}
      <Text style={styles.itemDesc}>
        Interval: {item.interval_days} {t('intervalDays')}
      </Text>
    </View>
  );

  const renderRecord = ({ item }: { item: VaccinationRecord }) => (
    <View style={styles.card}>
      <Text style={styles.itemName}>{item.animals?.name}</Text>
      <Text style={styles.itemDesc}>Vaccine: {item.vaccines?.name}</Text>
      <Text style={styles.itemDesc}>
        Administered: {new Date(item.administered_at).toLocaleDateString()}
      </Text>
      {item.paddocks?.name ? (
        <Text style={styles.itemDesc}>Paddock: {item.paddocks.name}</Text>
      ) : null}
    </View>
  );

  const renderUpcoming = ({ item }: { item: VaccinationRecord }) => {
    const daysUntilDue = Math.ceil(
      (new Date(item.next_due_date).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)
    );
    const isUrgent = daysUntilDue <= 7;

    return (
      <View style={[styles.card, isUrgent && styles.cardUrgent]}>
        {isUrgent && (
          <View style={styles.urgentBadge}>
            <AlertCircle size={16} color="#d32f2f" />
            <Text style={styles.urgentText}>Due Soon</Text>
          </View>
        )}
        <Text style={styles.itemName}>{item.animals?.name}</Text>
        <Text style={styles.itemDesc}>Vaccine: {item.vaccines?.name}</Text>
        <Text style={[styles.itemDesc, isUrgent && styles.dueTextUrgent]}>
          Due: {new Date(item.next_due_date).toLocaleDateString()} ({daysUntilDue} days)
        </Text>
      </View>
    );
  };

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
        <Text style={styles.title}>{t('vaccinations')}</Text>
        <TouchableOpacity
          style={styles.addButton}
          onPress={view === 'vaccines' ? openAddVaccineModal : openAddRecordModal}
        >
          <Plus size={24} color="#fff" />
        </TouchableOpacity>
      </View>

      <View style={styles.tabs}>
        <TouchableOpacity
          style={[styles.tab, view === 'records' && styles.tabActive]}
          onPress={() => setView('records')}
        >
          <Text style={[styles.tabText, view === 'records' && styles.tabTextActive]}>
            Records
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, view === 'upcoming' && styles.tabActive]}
          onPress={() => setView('upcoming')}
        >
          <Text style={[styles.tabText, view === 'upcoming' && styles.tabTextActive]}>
            {t('upcomingVaccinations')}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, view === 'vaccines' && styles.tabActive]}
          onPress={() => setView('vaccines')}
        >
          <Text style={[styles.tabText, view === 'vaccines' && styles.tabTextActive]}>
            {t('vaccines')}
          </Text>
        </TouchableOpacity>
      </View>

      {view === 'vaccines' && (
        <FlatList
          data={vaccines}
          keyExtractor={(item) => item.id}
          renderItem={renderVaccine}
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyText}>{t('noData')}</Text>
            </View>
          }
        />
      )}

      {view === 'records' && (
        <FlatList
          data={records}
          keyExtractor={(item) => item.id}
          renderItem={renderRecord}
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyText}>{t('noData')}</Text>
            </View>
          }
        />
      )}

      {view === 'upcoming' && (
        <FlatList
          data={upcomingVaccinations}
          keyExtractor={(item) => item.id}
          renderItem={renderUpcoming}
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyText}>{t('noData')}</Text>
            </View>
          }
        />
      )}

      <Modal visible={showModal} animationType="slide" transparent={true}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {modalType === 'vaccine' ? t('addVaccine') : 'Record Vaccination'}
              </Text>
              <TouchableOpacity onPress={() => setShowModal(false)}>
                <X size={24} color="#333" />
              </TouchableOpacity>
            </View>

            <ScrollView>
              {modalType === 'vaccine' && (
                <>
                  <TextInput
                    style={styles.input}
                    value={vaccineName}
                    onChangeText={setVaccineName}
                    placeholder={t('vaccineName')}
                  />
                  <TextInput
                    style={styles.input}
                    value={manufacturer}
                    onChangeText={setManufacturer}
                    placeholder={t('manufacturer')}
                  />
                  <TextInput
                    style={styles.input}
                    value={diseaseTarget}
                    onChangeText={setDiseaseTarget}
                    placeholder={t('diseaseTarget')}
                  />
                  <TextInput
                    style={styles.input}
                    value={intervalDays}
                    onChangeText={setIntervalDays}
                    placeholder={t('intervalDays')}
                    keyboardType="numeric"
                  />
                </>
              )}

              {modalType === 'record' && (
                <>
                  <Text style={styles.label}>{t('animals')}</Text>
                  <ScrollView style={styles.optionList}>
                    {animals.map((animal) => (
                      <TouchableOpacity
                        key={animal.id}
                        style={[
                          styles.optionButton,
                          selectedAnimal === animal.id && styles.optionButtonActive,
                        ]}
                        onPress={() => setSelectedAnimal(animal.id)}
                      >
                        <Text
                          style={[
                            styles.optionText,
                            selectedAnimal === animal.id && styles.optionTextActive,
                          ]}
                        >
                          {animal.name}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>

                  <Text style={styles.label}>{t('vaccines')}</Text>
                  {vaccines.map((vaccine) => (
                    <TouchableOpacity
                      key={vaccine.id}
                      style={[
                        styles.optionButton,
                        selectedVaccine === vaccine.id && styles.optionButtonActive,
                      ]}
                      onPress={() => setSelectedVaccine(vaccine.id)}
                    >
                      <Text
                        style={[
                          styles.optionText,
                          selectedVaccine === vaccine.id && styles.optionTextActive,
                        ]}
                      >
                        {vaccine.name}
                      </Text>
                    </TouchableOpacity>
                  ))}

                  <Text style={styles.label}>{t('paddocks')} (Optional)</Text>
                  {paddocks.map((paddock) => (
                    <TouchableOpacity
                      key={paddock.id}
                      style={[
                        styles.optionButton,
                        selectedPaddock === paddock.id && styles.optionButtonActive,
                      ]}
                      onPress={() => setSelectedPaddock(paddock.id)}
                    >
                      <Text
                        style={[
                          styles.optionText,
                          selectedPaddock === paddock.id && styles.optionTextActive,
                        ]}
                      >
                        {paddock.name}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </>
              )}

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
            </ScrollView>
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
  tabs: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  tab: {
    flex: 1,
    padding: 12,
    alignItems: 'center',
  },
  tabActive: {
    borderBottomWidth: 2,
    borderBottomColor: '#2c5f2d',
  },
  tabText: {
    fontSize: 14,
    color: '#666',
  },
  tabTextActive: {
    color: '#2c5f2d',
    fontWeight: '600',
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
  cardUrgent: {
    borderColor: '#d32f2f',
    borderWidth: 2,
  },
  urgentBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  urgentText: {
    color: '#d32f2f',
    fontWeight: 'bold',
    marginLeft: 4,
    fontSize: 12,
  },
  itemName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  itemDesc: {
    fontSize: 14,
    color: '#666',
    marginTop: 4,
  },
  dueTextUrgent: {
    color: '#d32f2f',
    fontWeight: '600',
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
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginTop: 12,
    marginBottom: 8,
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
  optionList: {
    maxHeight: 150,
    marginBottom: 12,
  },
  optionButton: {
    backgroundColor: '#f5f5f5',
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#ddd',
  },
  optionButtonActive: {
    backgroundColor: '#2c5f2d',
    borderColor: '#2c5f2d',
  },
  optionText: {
    fontSize: 16,
    color: '#333',
  },
  optionTextActive: {
    color: '#fff',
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
