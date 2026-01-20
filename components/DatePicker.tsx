import { useState, useEffect } from 'react';
import { View, Text, TextInput, StyleSheet, TouchableOpacity } from 'react-native';
import { useLanguage } from '@/contexts/LanguageContext';

interface DatePickerProps {
  value: string;
  onChange: (date: string) => void;
  placeholder?: string;
}

export default function DatePicker({ value, onChange, placeholder }: DatePickerProps) {
  const [day, setDay] = useState('');
  const [month, setMonth] = useState('');
  const [year, setYear] = useState('');
  const { language } = useLanguage();

  useEffect(() => {
    if (value && value.match(/^\d{4}-\d{2}-\d{2}$/)) {
      const [y, m, d] = value.split('-');
      setYear(y);
      setMonth(m);
      setDay(d);
    }
  }, []);

  const handleDayChange = (text: string) => {
    const cleaned = text.replace(/[^0-9]/g, '');
    if (cleaned.length <= 2) {
      const num = parseInt(cleaned);
      if (cleaned === '' || (num >= 1 && num <= 31)) {
        setDay(cleaned);
        updateDate(cleaned, month, year);
      }
    }
  };

  const handleMonthChange = (text: string) => {
    const cleaned = text.replace(/[^0-9]/g, '');
    if (cleaned.length <= 2) {
      const num = parseInt(cleaned);
      if (cleaned === '' || (num >= 1 && num <= 12)) {
        setMonth(cleaned);
        updateDate(day, cleaned, year);
      }
    }
  };

  const handleYearChange = (text: string) => {
    const cleaned = text.replace(/[^0-9]/g, '');
    if (cleaned.length <= 4) {
      setYear(cleaned);
      updateDate(day, month, cleaned);
    }
  };

  const updateDate = (d: string, m: string, y: string) => {
    if (d.length === 2 && m.length === 2 && y.length === 4) {
      const paddedDay = d.padStart(2, '0');
      const paddedMonth = m.padStart(2, '0');
      onChange(`${y}-${paddedMonth}-${paddedDay}`);
    } else if (d === '' && m === '' && y === '') {
      onChange('');
    }
  };

  return (
    <View style={styles.container}>
      <TextInput
        style={styles.input}
        value={day}
        onChangeText={handleDayChange}
        placeholder={language === 'tr' ? 'GG' : 'DD'}
        keyboardType="number-pad"
        maxLength={2}
      />
      <Text style={styles.separator}>/</Text>
      <TextInput
        style={styles.input}
        value={month}
        onChangeText={handleMonthChange}
        placeholder={language === 'tr' ? 'AA' : 'MM'}
        keyboardType="number-pad"
        maxLength={2}
      />
      <Text style={styles.separator}>/</Text>
      <TextInput
        style={styles.inputYear}
        value={year}
        onChangeText={handleYearChange}
        placeholder={language === 'tr' ? 'YYYY' : 'YYYY'}
        keyboardType="number-pad"
        maxLength={4}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ddd',
    paddingHorizontal: 8,
    height: 48,
  },
  input: {
    width: 50,
    padding: 8,
    fontSize: 16,
    textAlign: 'center',
  },
  inputYear: {
    width: 70,
    padding: 8,
    fontSize: 16,
    textAlign: 'center',
  },
  separator: {
    fontSize: 16,
    color: '#666',
    paddingHorizontal: 2,
  },
});
