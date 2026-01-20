import { useState, useEffect } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet, TextInput, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { Plus, Search, Camera } from 'lucide-react-native';
import { supabase } from '@/lib/supabase';
import { useLanguage } from '@/contexts/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import BarcodeScanner from '@/components/BarcodeScanner';

interface Animal {
  id: string;
  name: string;
  tag_number: string;
  breed_id: string;
  gender: string;
  status: string;
  breeds?: { name: string };
}

export default function AnimalsScreen() {
  const [animals, setAnimals] = useState<Animal[]>([]);
  const [filteredAnimals, setFilteredAnimals] = useState<Animal[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [showScanner, setShowScanner] = useState(false);
  const { t } = useLanguage();
  const { user } = useAuth();
  const router = useRouter();

  const handleBarcodeScan = (data: string) => {
    setSearchQuery(data);
    setShowScanner(false);
  };

  useEffect(() => {
    loadAnimals();
  }, []);

  useEffect(() => {
    if (searchQuery) {
      const filtered = animals.filter(
        (animal) =>
          animal.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          animal.tag_number.toLowerCase().includes(searchQuery.toLowerCase())
      );
      setFilteredAnimals(filtered);
    } else {
      setFilteredAnimals(animals);
    }
  }, [searchQuery, animals]);

  const loadAnimals = async () => {
    const { data, error } = await supabase
      .from('animals')
      .select('*, breeds(name)')
      .eq('user_id', user?.id)
      .eq('is_deleted', false)
      .order('created_at', { ascending: false });

    if (data) {
      setAnimals(data);
      setFilteredAnimals(data);
    }
    setLoading(false);
  };

  const renderAnimal = ({ item }: { item: Animal }) => (
    <TouchableOpacity
      style={styles.card}
      onPress={() => router.push({ pathname: '/animal-detail', params: { id: item.id } } as any)}
    >
      <View style={styles.cardHeader}>
        <Text style={styles.animalName}>{item.name}</Text>
        <Text style={[styles.status, item.status === 'active' && styles.statusActive]}>
          {t(item.status)}
        </Text>
      </View>
      <Text style={styles.detail}>{t('tagNumber')}: {item.tag_number}</Text>
      <Text style={styles.detail}>{t('breed')}: {item.breeds?.name || '-'}</Text>
      <Text style={styles.detail}>{t('gender')}: {t(item.gender)}</Text>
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
        <Text style={styles.title}>{t('animals')}</Text>
        <TouchableOpacity
          style={styles.addButton}
          onPress={() => router.push('/add-animal' as any)}
        >
          <Plus size={24} color="#fff" />
        </TouchableOpacity>
      </View>

      <View style={styles.searchContainer}>
        <Search size={20} color="#666" />
        <TextInput
          style={styles.searchInput}
          placeholder={t('search')}
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
        <TouchableOpacity onPress={() => setShowScanner(true)} style={styles.scanIconButton}>
          <Camera size={20} color="#666" />
        </TouchableOpacity>
      </View>

      <FlatList
        data={filteredAnimals}
        keyExtractor={(item) => item.id}
        renderItem={renderAnimal}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>{t('noData')}</Text>
          </View>
        }
      />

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
  addButton: {
    backgroundColor: '#2c5f2d',
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    margin: 16,
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ddd',
  },
  searchInput: {
    flex: 1,
    marginLeft: 8,
    fontSize: 16,
  },
  scanIconButton: {
    padding: 8,
    marginLeft: 8,
  },
  list: {
    padding: 16,
    paddingTop: 0,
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
  animalName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  status: {
    fontSize: 12,
    color: '#666',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    backgroundColor: '#f0f0f0',
  },
  statusActive: {
    backgroundColor: '#e8f5e9',
    color: '#2c5f2d',
  },
  detail: {
    fontSize: 14,
    color: '#666',
    marginTop: 4,
  },
  emptyContainer: {
    padding: 32,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 16,
    color: '#999',
  },
});
