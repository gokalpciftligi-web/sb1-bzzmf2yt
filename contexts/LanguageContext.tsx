import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

type Language = 'en' | 'tr';

interface Translations {
  [key: string]: {
    en: string;
    tr: string;
  };
}

const translations: Translations = {
  appName: { en: 'CenigaFarm', tr: 'CenigaFarm' },
  login: { en: 'Login', tr: 'Giriş Yap' },
  register: { en: 'Register', tr: 'Kayıt Ol' },
  email: { en: 'Email', tr: 'E-posta' },
  password: { en: 'Password', tr: 'Şifre' },
  fullName: { en: 'Full Name', tr: 'Ad Soyad' },
  farmName: { en: 'Farm Name', tr: 'Çiftlik Adı' },
  signIn: { en: 'Sign In', tr: 'Giriş' },
  signUp: { en: 'Sign Up', tr: 'Kayıt' },
  dontHaveAccount: { en: "Don't have an account?", tr: 'Hesabınız yok mu?' },
  alreadyHaveAccount: { en: 'Already have an account?', tr: 'Zaten hesabınız var mı?' },
  logout: { en: 'Logout', tr: 'Çıkış Yap' },
  animals: { en: 'Animals', tr: 'Hayvanlar' },
  paddocks: { en: 'Paddocks', tr: 'Padoklar' },
  feeding: { en: 'Feeding', tr: 'Yemleme' },
  vaccinations: { en: 'Vaccinations', tr: 'Aşılar' },
  profile: { en: 'Profile', tr: 'Profil' },
  addAnimal: { en: 'Add Animal', tr: 'Hayvan Ekle' },
  animalName: { en: 'Animal Name', tr: 'Hayvan Adı' },
  tagNumber: { en: 'Tag Number', tr: 'Küpe Numarası' },
  breed: { en: 'Breed', tr: 'Irk' },
  birthDate: { en: 'Birth Date', tr: 'Doğum Tarihi' },
  gender: { en: 'Gender', tr: 'Cinsiyet' },
  male: { en: 'Male', tr: 'Erkek' },
  female: { en: 'Female', tr: 'Dişi' },
  mother: { en: 'Mother', tr: 'Anne' },
  father: { en: 'Father', tr: 'Baba' },
  status: { en: 'Status', tr: 'Durum' },
  active: { en: 'Active', tr: 'Aktif' },
  sold: { en: 'Sold', tr: 'Satıldı' },
  deceased: { en: 'Deceased', tr: 'Öldü' },
  notes: { en: 'Notes', tr: 'Notlar' },
  save: { en: 'Save', tr: 'Kaydet' },
  cancel: { en: 'Cancel', tr: 'İptal' },
  breeds: { en: 'Breeds', tr: 'Irklar' },
  addBreed: { en: 'Add Breed', tr: 'Irk Ekle' },
  breedName: { en: 'Breed Name', tr: 'Irk Adı' },
  species: { en: 'Species', tr: 'Tür' },
  cattle: { en: 'Cattle', tr: 'Sığır' },
  sheep: { en: 'Sheep', tr: 'Koyun' },
  goat: { en: 'Goat', tr: 'Keçi' },
  addPaddock: { en: 'Add Paddock', tr: 'Padok Ekle' },
  paddockName: { en: 'Paddock Name', tr: 'Padok Adı' },
  areaSize: { en: 'Area Size', tr: 'Alan Büyüklüğü' },
  capacity: { en: 'Capacity', tr: 'Kapasite' },
  addVaccine: { en: 'Add Vaccine', tr: 'Aşı Ekle' },
  vaccineName: { en: 'Vaccine Name', tr: 'Aşı Adı' },
  manufacturer: { en: 'Manufacturer', tr: 'Üretici' },
  diseaseTarget: { en: 'Disease Target', tr: 'Hedef Hastalık' },
  dosageInfo: { en: 'Dosage Info', tr: 'Doz Bilgisi' },
  intervalDays: { en: 'Interval (Days)', tr: 'Aralık (Gün)' },
  weight: { en: 'Weight', tr: 'Ağırlık' },
  addWeight: { en: 'Add Weight', tr: 'Ağırlık Ekle' },
  weightHistory: { en: 'Weight History', tr: 'Ağırlık Geçmişi' },
  rations: { en: 'Rations', tr: 'Rasyonlar' },
  addRation: { en: 'Add Ration', tr: 'Rasyon Ekle' },
  rationName: { en: 'Ration Name', tr: 'Rasyon Adı' },
  ingredients: { en: 'Ingredients', tr: 'İçindekiler' },
  addIngredient: { en: 'Add Ingredient', tr: 'İçerik Ekle' },
  quantity: { en: 'Quantity', tr: 'Miktar' },
  pedigree: { en: 'Pedigree', tr: 'Soy Ağacı' },
  inbreedingWarning: { en: 'Inbreeding Warning', tr: 'Akrabalı Çiftleşme Uyarısı' },
  upcomingVaccinations: { en: 'Upcoming Vaccinations', tr: 'Yaklaşan Aşılar' },
  dueDate: { en: 'Due Date', tr: 'Vade Tarihi' },
  aboutUs: { en: 'About Us', tr: 'Hakkımızda' },
  contactUs: { en: 'Contact Us', tr: 'İletişim' },
  ourProducts: { en: 'Our Products', tr: 'Ürünlerimiz' },
  description: { en: 'Description', tr: 'Açıklama' },
  delete: { en: 'Delete', tr: 'Sil' },
  edit: { en: 'Edit', tr: 'Düzenle' },
  search: { en: 'Search', tr: 'Ara' },
  loading: { en: 'Loading...', tr: 'Yükleniyor...' },
  noData: { en: 'No data available', tr: 'Veri bulunamadı' },
  error: { en: 'Error', tr: 'Hata' },
  backup: { en: 'Backup Data', tr: 'Veri Yedekle' },
  restore: { en: 'Restore Data', tr: 'Veri Geri Yükle' },
  exportData: { en: 'Export Data', tr: 'Veriyi Dışa Aktar' },
  importData: { en: 'Import Data', tr: 'Veriyi İçe Aktar' },
  backupSuccess: { en: 'Backup created successfully', tr: 'Yedek başarıyla oluşturuldu' },
  restoreSuccess: { en: 'Data restored successfully', tr: 'Veri başarıyla geri yüklendi' },
  backupDescription: { en: 'Export all your farm data to a file', tr: 'Tüm çiftlik verilerinizi bir dosyaya aktarın' },
  restoreDescription: { en: 'Import data from a backup file', tr: 'Yedek dosyasından veri içe aktarın' },
};

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string) => string;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<Language>('en');

  useEffect(() => {
    loadLanguage();
  }, []);

  const loadLanguage = async () => {
    const savedLanguage = await AsyncStorage.getItem('language');
    if (savedLanguage === 'en' || savedLanguage === 'tr') {
      setLanguageState(savedLanguage);
    }
  };

  const setLanguage = async (lang: Language) => {
    setLanguageState(lang);
    await AsyncStorage.setItem('language', lang);
  };

  const t = (key: string): string => {
    return translations[key]?.[language] || key;
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (context === undefined) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
}
