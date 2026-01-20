import { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Modal,
  TextInput,
  ActivityIndicator,
  Alert,
  Platform,
} from 'react-native';
import { LogOut, X, Globe, Download, Upload } from 'lucide-react-native';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { useRouter } from 'expo-router';

interface Breed {
  id: string;
  name: string;
  species: string;
  description: string;
}

interface Profile {
  full_name: string;
  farm_name: string;
}

export default function ProfileScreen() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [breeds, setBreeds] = useState<Breed[]>([]);
  const [showBreedModal, setShowBreedModal] = useState(false);
  const [showLanguageModal, setShowLanguageModal] = useState(false);
  const [editingBreed, setEditingBreed] = useState<Breed | null>(null);
  const [breedName, setBreedName] = useState('');
  const [species, setSpecies] = useState('cattle');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [backupLoading, setBackupLoading] = useState(false);

  const { user, signOut } = useAuth();
  const { language, setLanguage, t } = useLanguage();
  const router = useRouter();

  useEffect(() => {
    loadProfile();
    loadBreeds();
  }, []);

  const loadProfile = async () => {
    const { data } = await supabase.from('profiles').select('*').eq('id', user?.id).single();
    if (data) setProfile(data);
    setLoading(false);
  };

  const loadBreeds = async () => {
    const { data } = await supabase
      .from('breeds')
      .select('*')
      .eq('user_id', user?.id)
      .order('name');
    if (data) setBreeds(data);
  };

  const openAddBreedModal = () => {
    setEditingBreed(null);
    setBreedName('');
    setSpecies('cattle');
    setDescription('');
    setShowBreedModal(true);
  };

  const openEditBreedModal = (breed: Breed) => {
    setEditingBreed(breed);
    setBreedName(breed.name);
    setSpecies(breed.species);
    setDescription(breed.description);
    setShowBreedModal(true);
  };

  const handleSaveBreed = async () => {
    if (!breedName) {
      Alert.alert('Error', 'Please enter breed name');
      return;
    }

    setSaving(true);

    const breedData = {
      user_id: user?.id,
      name: breedName,
      species,
      description,
    };

    if (editingBreed) {
      const { error } = await supabase
        .from('breeds')
        .update(breedData)
        .eq('id', editingBreed.id);

      if (!error) {
        setShowBreedModal(false);
        loadBreeds();
      }
    } else {
      const { error } = await supabase.from('breeds').insert([breedData]);

      if (!error) {
        setShowBreedModal(false);
        loadBreeds();
      }
    }

    setSaving(false);
  };

  const handleDeleteBreed = (breed: Breed) => {
    Alert.alert(t('delete'), 'Are you sure you want to delete this breed?', [
      { text: t('cancel'), style: 'cancel' },
      {
        text: t('delete'),
        style: 'destructive',
        onPress: async () => {
          await supabase.from('breeds').delete().eq('id', breed.id);
          loadBreeds();
        },
      },
    ]);
  };

  const handleLogout = async () => {
    Alert.alert(t('logout'), 'Are you sure you want to logout?', [
      { text: t('cancel'), style: 'cancel' },
      {
        text: t('logout'),
        onPress: async () => {
          await signOut();
        },
      },
    ]);
  };

  const handleChangeLanguage = async (lang: 'en' | 'tr') => {
    await setLanguage(lang);
    await supabase
      .from('profiles')
      .update({ language_preference: lang })
      .eq('id', user?.id);
    setShowLanguageModal(false);
  };

  const handleBackup = async () => {
    try {
      setBackupLoading(true);

      // Fetch all user data
      const [
        { data: animals },
        { data: breeds },
        { data: paddocks },
        { data: paddockAssignments },
        { data: rationIngredients },
        { data: rations },
        { data: rationComponents },
        { data: feedingRecords },
        { data: vaccines },
        { data: vaccinationRecords },
        { data: weightRecords },
      ] = await Promise.all([
        supabase.from('animals').select('*').eq('user_id', user?.id),
        supabase.from('breeds').select('*').eq('user_id', user?.id),
        supabase.from('paddocks').select('*').eq('user_id', user?.id),
        supabase.from('paddock_assignments').select('*, animals!inner(user_id)').eq('animals.user_id', user?.id),
        supabase.from('ration_ingredients').select('*').eq('user_id', user?.id),
        supabase.from('rations').select('*').eq('user_id', user?.id),
        supabase.from('ration_components').select('*, rations!inner(user_id)').eq('rations.user_id', user?.id),
        supabase.from('paddock_feeding_records').select('*').eq('user_id', user?.id),
        supabase.from('vaccines').select('*').eq('user_id', user?.id),
        supabase.from('vaccination_records').select('*').eq('user_id', user?.id),
        supabase.from('weight_records').select('*, animals!inner(user_id)').eq('animals.user_id', user?.id),
      ]);

      const backupData = {
        version: '1.0',
        exportedAt: new Date().toISOString(),
        farmName: profile?.farm_name || '',
        data: {
          animals: animals || [],
          breeds: breeds || [],
          paddocks: paddocks || [],
          paddockAssignments: paddockAssignments || [],
          rationIngredients: rationIngredients || [],
          rations: rations || [],
          rationComponents: rationComponents || [],
          feedingRecords: feedingRecords || [],
          vaccines: vaccines || [],
          vaccinationRecords: vaccinationRecords || [],
          weightRecords: weightRecords || [],
        },
      };

      const jsonString = JSON.stringify(backupData, null, 2);
      const fileName = `CenigaFarm_Backup_${new Date().toISOString().split('T')[0]}.json`;

      if (Platform.OS === 'web') {
        const blob = new Blob([jsonString], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = fileName;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
        Alert.alert(t('backupSuccess'), 'Backup file downloaded');
      } else {
        Alert.alert(t('error'), 'Backup is only available on web version');
      }

      setBackupLoading(false);
    } catch (error) {
      setBackupLoading(false);
      Alert.alert(t('error'), 'Failed to create backup');
      console.error('Backup error:', error);
    }
  };

  const handleRestore = async () => {
    Alert.alert(t('error'), 'Restore is only available on mobile app');
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#2c5f2d" />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>{t('profile')}</Text>
      </View>

      <View style={styles.section}>
        <View style={styles.profileCard}>
          <Text style={styles.profileName}>{profile?.full_name}</Text>
          {profile?.farm_name ? (
            <Text style={styles.profileFarm}>{profile.farm_name}</Text>
          ) : null}
          <Text style={styles.profileEmail}>{user?.email}</Text>
        </View>
      </View>

      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>{t('breeds')}</Text>
          <TouchableOpacity style={styles.addButton} onPress={openAddBreedModal}>
            <Text style={styles.addButtonText}>+ Add</Text>
          </TouchableOpacity>
        </View>

        {breeds.map((breed) => (
          <TouchableOpacity
            key={breed.id}
            style={styles.breedCard}
            onPress={() => openEditBreedModal(breed)}
            onLongPress={() => handleDeleteBreed(breed)}
          >
            <View>
              <Text style={styles.breedName}>{breed.name}</Text>
              <Text style={styles.breedSpecies}>{t(breed.species)}</Text>
              {breed.description ? (
                <Text style={styles.breedDesc}>{breed.description}</Text>
              ) : null}
            </View>
          </TouchableOpacity>
        ))}

        {breeds.length === 0 && (
          <Text style={styles.emptyText}>No breeds added yet</Text>
        )}
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Settings</Text>

        <TouchableOpacity
          style={styles.settingItem}
          onPress={() => setShowLanguageModal(true)}
        >
          <View style={styles.settingLeft}>
            <Globe size={20} color="#2c5f2d" />
            <Text style={styles.settingText}>Language</Text>
          </View>
          <Text style={styles.settingValue}>
            {language === 'en' ? 'English' : 'Türkçe'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.settingItem}
          onPress={handleBackup}
          disabled={backupLoading}
        >
          <View style={styles.settingLeft}>
            {backupLoading ? (
              <ActivityIndicator size="small" color="#2c5f2d" />
            ) : (
              <Download size={20} color="#2c5f2d" />
            )}
            <Text style={styles.settingText}>{t('backup')}</Text>
          </View>
        </TouchableOpacity>

        {Platform.OS !== 'web' && (
          <TouchableOpacity
            style={styles.settingItem}
            onPress={handleRestore}
            disabled={backupLoading}
          >
            <View style={styles.settingLeft}>
              {backupLoading ? (
                <ActivityIndicator size="small" color="#2c5f2d" />
              ) : (
                <Upload size={20} color="#2c5f2d" />
              )}
              <Text style={styles.settingText}>{t('restore')}</Text>
            </View>
          </TouchableOpacity>
        )}

        <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
          <LogOut size={20} color="#d32f2f" />
          <Text style={styles.logoutText}>{t('logout')}</Text>
        </TouchableOpacity>
      </View>

      <Modal visible={showBreedModal} animationType="slide" transparent={true}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {editingBreed ? t('edit') + ' ' + t('breed') : t('addBreed')}
              </Text>
              <TouchableOpacity onPress={() => setShowBreedModal(false)}>
                <X size={24} color="#333" />
              </TouchableOpacity>
            </View>

            <TextInput
              style={styles.input}
              value={breedName}
              onChangeText={setBreedName}
              placeholder={t('breedName')}
            />

            <Text style={styles.label}>{t('species')}</Text>
            <View style={styles.speciesContainer}>
              {['cattle', 'sheep', 'goat'].map((s) => (
                <TouchableOpacity
                  key={s}
                  style={[styles.speciesButton, species === s && styles.speciesButtonActive]}
                  onPress={() => setSpecies(s)}
                >
                  <Text
                    style={[styles.speciesText, species === s && styles.speciesTextActive]}
                  >
                    {t(s)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <TextInput
              style={[styles.input, styles.textArea]}
              value={description}
              onChangeText={setDescription}
              placeholder={t('description')}
              multiline
              numberOfLines={3}
            />

            <TouchableOpacity
              style={[styles.saveButton, saving && styles.saveButtonDisabled]}
              onPress={handleSaveBreed}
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

      <Modal visible={showLanguageModal} animationType="fade" transparent={true}>
        <View style={styles.modalOverlay}>
          <View style={styles.languageModal}>
            <Text style={styles.languageTitle}>Select Language</Text>

            <TouchableOpacity
              style={[styles.languageOption, language === 'en' && styles.languageOptionActive]}
              onPress={() => handleChangeLanguage('en')}
            >
              <Text
                style={[
                  styles.languageOptionText,
                  language === 'en' && styles.languageOptionTextActive,
                ]}
              >
                English
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.languageOption, language === 'tr' && styles.languageOptionActive]}
              onPress={() => handleChangeLanguage('tr')}
            >
              <Text
                style={[
                  styles.languageOptionText,
                  language === 'tr' && styles.languageOptionTextActive,
                ]}
              >
                Türkçe
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.languageCancel}
              onPress={() => setShowLanguageModal(false)}
            >
              <Text style={styles.languageCancelText}>{t('cancel')}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </ScrollView>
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
  addButton: {
    backgroundColor: '#2c5f2d',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 6,
  },
  addButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  profileCard: {
    backgroundColor: '#fff',
    padding: 20,
    borderRadius: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  profileName: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  profileFarm: {
    fontSize: 16,
    color: '#2c5f2d',
    marginBottom: 4,
  },
  profileEmail: {
    fontSize: 14,
    color: '#666',
  },
  breedCard: {
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 8,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  breedName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  breedSpecies: {
    fontSize: 14,
    color: '#2c5f2d',
    marginTop: 4,
  },
  breedDesc: {
    fontSize: 14,
    color: '#666',
    marginTop: 4,
  },
  emptyText: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
    padding: 20,
  },
  settingItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 8,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  settingLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  settingText: {
    fontSize: 16,
    color: '#333',
    marginLeft: 12,
  },
  settingValue: {
    fontSize: 16,
    color: '#666',
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 8,
    marginTop: 8,
    borderWidth: 1,
    borderColor: '#d32f2f',
  },
  logoutText: {
    fontSize: 16,
    color: '#d32f2f',
    fontWeight: '600',
    marginLeft: 8,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
    width: '90%',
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
    marginTop: 8,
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
  speciesContainer: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  speciesButton: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ddd',
    backgroundColor: '#f5f5f5',
    alignItems: 'center',
  },
  speciesButtonActive: {
    backgroundColor: '#2c5f2d',
    borderColor: '#2c5f2d',
  },
  speciesText: {
    fontSize: 14,
    color: '#333',
  },
  speciesTextActive: {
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
  languageModal: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
    width: '80%',
  },
  languageTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 16,
  },
  languageOption: {
    padding: 16,
    borderRadius: 8,
    backgroundColor: '#f5f5f5',
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#ddd',
  },
  languageOptionActive: {
    backgroundColor: '#2c5f2d',
    borderColor: '#2c5f2d',
  },
  languageOptionText: {
    fontSize: 16,
    color: '#333',
    textAlign: 'center',
  },
  languageOptionTextActive: {
    color: '#fff',
    fontWeight: '600',
  },
  languageCancel: {
    padding: 16,
    marginTop: 8,
  },
  languageCancelText: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
  },
});
