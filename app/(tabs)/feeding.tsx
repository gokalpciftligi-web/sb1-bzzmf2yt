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
import { Plus, X } from 'lucide-react-native';
import { supabase } from '@/lib/supabase';
import { useLanguage } from '@/contexts/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';

interface Ration {
  id: string;
  name: string;
  description: string;
}

interface Ingredient {
  id: string;
  name: string;
  unit: string;
}

interface Paddock {
  id: string;
  name: string;
}

export default function FeedingScreen() {
  const [view, setView] = useState<'rations' | 'ingredients' | 'feeding'>('rations');
  const [rations, setRations] = useState<Ration[]>([]);
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [paddocks, setPaddocks] = useState<Paddock[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [modalType, setModalType] = useState<'ration' | 'ingredient' | 'feeding'>('ration');

  const [rationName, setRationName] = useState('');
  const [rationDesc, setRationDesc] = useState('');
  const [ingredientName, setIngredientName] = useState('');
  const [unit, setUnit] = useState('kg');
  const [selectedPaddock, setSelectedPaddock] = useState('');
  const [selectedRation, setSelectedRation] = useState('');
  const [quantity, setQuantity] = useState('');
  const [saving, setSaving] = useState(false);

  const { t } = useLanguage();
  const { user } = useAuth();

  useEffect(() => {
    loadData();
  }, [view]);

  const loadData = async () => {
    setLoading(true);
    await Promise.all([loadRations(), loadIngredients(), loadPaddocks()]);
    setLoading(false);
  };

  const loadRations = async () => {
    const { data } = await supabase
      .from('rations')
      .select('*')
      .eq('user_id', user?.id)
      .order('created_at', { ascending: false });
    if (data) setRations(data);
  };

  const loadIngredients = async () => {
    const { data } = await supabase
      .from('ration_ingredients')
      .select('*')
      .eq('user_id', user?.id)
      .order('name');
    if (data) setIngredients(data);
  };

  const loadPaddocks = async () => {
    const { data } = await supabase
      .from('paddocks')
      .select('id, name')
      .eq('user_id', user?.id)
      .order('name');
    if (data) setPaddocks(data);
  };

  const openAddRationModal = () => {
    setModalType('ration');
    setRationName('');
    setRationDesc('');
    setShowModal(true);
  };

  const openAddIngredientModal = () => {
    setModalType('ingredient');
    setIngredientName('');
    setUnit('kg');
    setShowModal(true);
  };

  const openAddFeedingModal = () => {
    setModalType('feeding');
    setSelectedPaddock('');
    setSelectedRation('');
    setQuantity('');
    setShowModal(true);
  };

  const handleSaveRation = async () => {
    if (!rationName) {
      Alert.alert('Error', 'Please enter ration name');
      return;
    }

    setSaving(true);
    const { error } = await supabase.from('rations').insert([
      {
        user_id: user?.id,
        name: rationName,
        description: rationDesc,
      },
    ]);

    setSaving(false);
    if (!error) {
      setShowModal(false);
      loadRations();
    }
  };

  const handleSaveIngredient = async () => {
    if (!ingredientName) {
      Alert.alert('Error', 'Please enter ingredient name');
      return;
    }

    setSaving(true);
    const { error } = await supabase.from('ration_ingredients').insert([
      {
        user_id: user?.id,
        name: ingredientName,
        unit,
      },
    ]);

    setSaving(false);
    if (!error) {
      setShowModal(false);
      loadIngredients();
    }
  };

  const handleSaveFeeding = async () => {
    if (!selectedPaddock || !selectedRation || !quantity) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    setSaving(true);
    const { error } = await supabase.from('paddock_feeding_records').insert([
      {
        user_id: user?.id,
        paddock_id: selectedPaddock,
        ration_id: selectedRation,
        quantity: parseFloat(quantity),
      },
    ]);

    setSaving(false);
    if (!error) {
      setShowModal(false);
      Alert.alert('Success', 'Feeding record saved');
    }
  };

  const handleSave = () => {
    if (modalType === 'ration') return handleSaveRation();
    if (modalType === 'ingredient') return handleSaveIngredient();
    if (modalType === 'feeding') return handleSaveFeeding();
  };

  const renderRation = ({ item }: { item: Ration }) => (
    <View style={styles.card}>
      <Text style={styles.itemName}>{item.name}</Text>
      {item.description ? <Text style={styles.itemDesc}>{item.description}</Text> : null}
    </View>
  );

  const renderIngredient = ({ item }: { item: Ingredient }) => (
    <View style={styles.card}>
      <Text style={styles.itemName}>{item.name}</Text>
      <Text style={styles.itemDesc}>Unit: {item.unit}</Text>
    </View>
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
        <Text style={styles.title}>{t('feeding')}</Text>
        <TouchableOpacity
          style={styles.addButton}
          onPress={
            view === 'rations'
              ? openAddRationModal
              : view === 'ingredients'
              ? openAddIngredientModal
              : openAddFeedingModal
          }
        >
          <Plus size={24} color="#fff" />
        </TouchableOpacity>
      </View>

      <View style={styles.tabs}>
        <TouchableOpacity
          style={[styles.tab, view === 'rations' && styles.tabActive]}
          onPress={() => setView('rations')}
        >
          <Text style={[styles.tabText, view === 'rations' && styles.tabTextActive]}>
            {t('rations')}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, view === 'ingredients' && styles.tabActive]}
          onPress={() => setView('ingredients')}
        >
          <Text style={[styles.tabText, view === 'ingredients' && styles.tabTextActive]}>
            {t('ingredients')}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, view === 'feeding' && styles.tabActive]}
          onPress={() => setView('feeding')}
        >
          <Text style={[styles.tabText, view === 'feeding' && styles.tabTextActive]}>
            Feed Paddock
          </Text>
        </TouchableOpacity>
      </View>

      {view === 'rations' && (
        <FlatList
          data={rations}
          keyExtractor={(item) => item.id}
          renderItem={renderRation}
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyText}>{t('noData')}</Text>
            </View>
          }
        />
      )}

      {view === 'ingredients' && (
        <FlatList
          data={ingredients}
          keyExtractor={(item) => item.id}
          renderItem={renderIngredient}
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyText}>{t('noData')}</Text>
            </View>
          }
        />
      )}

      {view === 'feeding' && (
        <View style={styles.feedingContainer}>
          <Text style={styles.feedingText}>
            Record paddock feeding by clicking the + button above
          </Text>
        </View>
      )}

      <Modal visible={showModal} animationType="slide" transparent={true}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {modalType === 'ration'
                  ? t('addRation')
                  : modalType === 'ingredient'
                  ? t('addIngredient')
                  : 'Record Feeding'}
              </Text>
              <TouchableOpacity onPress={() => setShowModal(false)}>
                <X size={24} color="#333" />
              </TouchableOpacity>
            </View>

            <ScrollView>
              {modalType === 'ration' && (
                <>
                  <TextInput
                    style={styles.input}
                    value={rationName}
                    onChangeText={setRationName}
                    placeholder={t('rationName')}
                  />
                  <TextInput
                    style={[styles.input, styles.textArea]}
                    value={rationDesc}
                    onChangeText={setRationDesc}
                    placeholder={t('description')}
                    multiline
                    numberOfLines={3}
                  />
                </>
              )}

              {modalType === 'ingredient' && (
                <>
                  <TextInput
                    style={styles.input}
                    value={ingredientName}
                    onChangeText={setIngredientName}
                    placeholder="Ingredient Name"
                  />
                  <TextInput
                    style={styles.input}
                    value={unit}
                    onChangeText={setUnit}
                    placeholder="Unit (kg, lbs, etc.)"
                  />
                </>
              )}

              {modalType === 'feeding' && (
                <>
                  <Text style={styles.label}>{t('paddocks')}</Text>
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

                  <Text style={styles.label}>{t('rations')}</Text>
                  {rations.map((ration) => (
                    <TouchableOpacity
                      key={ration.id}
                      style={[
                        styles.optionButton,
                        selectedRation === ration.id && styles.optionButtonActive,
                      ]}
                      onPress={() => setSelectedRation(ration.id)}
                    >
                      <Text
                        style={[
                          styles.optionText,
                          selectedRation === ration.id && styles.optionTextActive,
                        ]}
                      >
                        {ration.name}
                      </Text>
                    </TouchableOpacity>
                  ))}

                  <Text style={styles.label}>{t('quantity')}</Text>
                  <TextInput
                    style={styles.input}
                    value={quantity}
                    onChangeText={setQuantity}
                    placeholder={t('quantity')}
                    keyboardType="numeric"
                  />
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
  feedingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  feedingText: {
    fontSize: 16,
    color: '#999',
    textAlign: 'center',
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
  textArea: {
    height: 80,
    textAlignVertical: 'top',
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
