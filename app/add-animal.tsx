import { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Camera, X } from 'lucide-react-native';
import { supabase } from '@/lib/supabase';
import { useLanguage } from '@/contexts/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import BarcodeScanner from '@/components/BarcodeScanner';
import DatePicker from '@/components/DatePicker';

interface Breed {
  id: string;
  name: string;
}

interface Animal {
  id: string;
  name: string;
}

export default function AddAnimalScreen() {
  const [name, setName] = useState('');
  const [tagNumber, setTagNumber] = useState('');
  const [breedId, setBreedId] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [gender, setGender] = useState('male');
  const [motherId, setMotherId] = useState('');
  const [fatherId, setFatherId] = useState('');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [breeds, setBreeds] = useState<Breed[]>([]);
  const [animals, setAnimals] = useState<Animal[]>([]);
  const [showBreedPicker, setShowBreedPicker] = useState(false);
  const [showMotherPicker, setShowMotherPicker] = useState(false);
  const [showFatherPicker, setShowFatherPicker] = useState(false);
  const [showScanner, setShowScanner] = useState(false);

  const { t } = useLanguage();
  const { user } = useAuth();
  const router = useRouter();

  const handleBarcodeScan = (data: string) => {
    setTagNumber(data);
    setShowScanner(false);
  };

  useEffect(() => {
    loadBreeds();
    loadAnimals();
  }, []);

  const loadBreeds = async () => {
    const { data } = await supabase
      .from('breeds')
      .select('*')
      .eq('user_id', user?.id)
      .order('name');
    if (data) setBreeds(data);
  };

  const loadAnimals = async () => {
    const { data } = await supabase
      .from('animals')
      .select('id, name, gender')
      .eq('user_id', user?.id)
      .eq('status', 'active')
      .order('name');
    if (data) setAnimals(data);
  };

  const checkInbreeding = (mother: string, father: string): boolean => {
    if (!mother || !father || mother === father) {
      return true;
    }
    return false;
  };

  const handleSave = async () => {
    if (!name || !gender) {
      Alert.alert(t('error') || 'Error', 'Please fill in required fields');
      return;
    }

    if (motherId && fatherId && checkInbreeding(motherId, fatherId)) {
      Alert.alert(
        t('inbreedingWarning'),
        'Warning: Potential inbreeding detected. Continue anyway?',
        [
          { text: t('cancel'), style: 'cancel' },
          { text: 'Continue', onPress: saveAnimal },
        ]
      );
      return;
    }

    await saveAnimal();
  };

  const saveAnimal = async () => {
    setLoading(true);

    const { error } = await supabase.from('animals').insert([
      {
        user_id: user?.id,
        name,
        tag_number: tagNumber,
        breed_id: breedId || null,
        birth_date: birthDate || null,
        gender,
        mother_id: motherId || null,
        father_id: fatherId || null,
        notes,
        status: 'active',
      },
    ]);

    setLoading(false);

    if (error) {
      Alert.alert('Error', error.message);
    } else {
      router.back();
    }
  };

  const getBreedName = () => {
    const breed = breeds.find((b) => b.id === breedId);
    return breed ? breed.name : t('breed');
  };

  const getAnimalName = (id: string) => {
    const animal = animals.find((a) => a.id === id);
    return animal ? animal.name : '';
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>{t('addAnimal')}</Text>
        <TouchableOpacity onPress={() => router.back()}>
          <X size={24} color="#333" />
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content}>
        <Text style={styles.label}>{t('animalName')} *</Text>
        <TextInput
          style={styles.input}
          value={name}
          onChangeText={setName}
          placeholder={t('animalName')}
        />

        <Text style={styles.label}>{t('tagNumber')}</Text>
        <View style={styles.tagInputContainer}>
          <TextInput
            style={[styles.input, styles.tagInput]}
            value={tagNumber}
            onChangeText={setTagNumber}
            placeholder={t('tagNumber')}
          />
          <TouchableOpacity style={styles.scanButton} onPress={() => setShowScanner(true)}>
            <Camera size={20} color="#2c5f2d" />
          </TouchableOpacity>
        </View>

        <Text style={styles.label}>{t('breed')}</Text>
        <TouchableOpacity
          style={styles.picker}
          onPress={() => setShowBreedPicker(!showBreedPicker)}
        >
          <Text style={styles.pickerText}>{getBreedName()}</Text>
        </TouchableOpacity>
        {showBreedPicker && (
          <View style={styles.pickerList}>
            {breeds.map((breed) => (
              <TouchableOpacity
                key={breed.id}
                style={styles.pickerItem}
                onPress={() => {
                  setBreedId(breed.id);
                  setShowBreedPicker(false);
                }}
              >
                <Text>{breed.name}</Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        <Text style={styles.label}>{t('birthDate')}</Text>
        <DatePicker
          value={birthDate}
          onChange={setBirthDate}
          placeholder={t('birthDate')}
        />

        <Text style={styles.label}>{t('gender')} *</Text>
        <View style={styles.genderContainer}>
          <TouchableOpacity
            style={[styles.genderButton, gender === 'male' && styles.genderButtonActive]}
            onPress={() => setGender('male')}
          >
            <Text style={[styles.genderText, gender === 'male' && styles.genderTextActive]}>
              {t('male')}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.genderButton, gender === 'female' && styles.genderButtonActive]}
            onPress={() => setGender('female')}
          >
            <Text style={[styles.genderText, gender === 'female' && styles.genderTextActive]}>
              {t('female')}
            </Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.label}>{t('mother')}</Text>
        <TouchableOpacity
          style={styles.picker}
          onPress={() => setShowMotherPicker(!showMotherPicker)}
        >
          <Text style={styles.pickerText}>{getAnimalName(motherId) || t('mother')}</Text>
        </TouchableOpacity>
        {showMotherPicker && (
          <View style={styles.pickerList}>
            {animals
              .filter((a) => a.gender === 'female')
              .map((animal) => (
                <TouchableOpacity
                  key={animal.id}
                  style={styles.pickerItem}
                  onPress={() => {
                    setMotherId(animal.id);
                    setShowMotherPicker(false);
                  }}
                >
                  <Text>{animal.name}</Text>
                </TouchableOpacity>
              ))}
          </View>
        )}

        <Text style={styles.label}>{t('father')}</Text>
        <TouchableOpacity
          style={styles.picker}
          onPress={() => setShowFatherPicker(!showFatherPicker)}
        >
          <Text style={styles.pickerText}>{getAnimalName(fatherId) || t('father')}</Text>
        </TouchableOpacity>
        {showFatherPicker && (
          <View style={styles.pickerList}>
            {animals
              .filter((a) => a.gender === 'male')
              .map((animal) => (
                <TouchableOpacity
                  key={animal.id}
                  style={styles.pickerItem}
                  onPress={() => {
                    setFatherId(animal.id);
                    setShowFatherPicker(false);
                  }}
                >
                  <Text>{animal.name}</Text>
                </TouchableOpacity>
              ))}
          </View>
        )}

        <Text style={styles.label}>{t('notes')}</Text>
        <TextInput
          style={[styles.input, styles.textArea]}
          value={notes}
          onChangeText={setNotes}
          placeholder={t('notes')}
          multiline
          numberOfLines={4}
        />

        <TouchableOpacity
          style={[styles.saveButton, loading && styles.saveButtonDisabled]}
          onPress={handleSave}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.saveButtonText}>{t('save')}</Text>
          )}
        </TouchableOpacity>
      </ScrollView>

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
  content: {
    flex: 1,
    padding: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
    marginTop: 12,
  },
  input: {
    backgroundColor: '#fff',
    padding: 12,
    borderRadius: 8,
    fontSize: 16,
    borderWidth: 1,
    borderColor: '#ddd',
  },
  tagInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  tagInput: {
    flex: 1,
    marginRight: 8,
  },
  scanButton: {
    backgroundColor: '#fff',
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#2c5f2d',
  },
  textArea: {
    height: 100,
    textAlignVertical: 'top',
  },
  picker: {
    backgroundColor: '#fff',
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ddd',
  },
  pickerText: {
    fontSize: 16,
    color: '#333',
  },
  pickerList: {
    backgroundColor: '#fff',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ddd',
    marginTop: 4,
    maxHeight: 200,
  },
  pickerItem: {
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  genderContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  genderButton: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ddd',
    backgroundColor: '#fff',
    alignItems: 'center',
  },
  genderButtonActive: {
    backgroundColor: '#2c5f2d',
    borderColor: '#2c5f2d',
  },
  genderText: {
    fontSize: 16,
    color: '#333',
  },
  genderTextActive: {
    color: '#fff',
  },
  saveButton: {
    backgroundColor: '#2c5f2d',
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 24,
    marginBottom: 32,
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
