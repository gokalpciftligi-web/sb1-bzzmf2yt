import { Tabs } from 'expo-router';
import { Home, Beef, Box, Syringe, User } from 'lucide-react-native';
import { useLanguage } from '@/contexts/LanguageContext';

export default function TabLayout() {
  const { t } = useLanguage();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: '#2c5f2d',
        tabBarInactiveTintColor: '#666',
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: t('animals'),
          tabBarIcon: ({ size, color }) => <Beef size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="paddocks"
        options={{
          title: t('paddocks'),
          tabBarIcon: ({ size, color }) => <Box size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="feeding"
        options={{
          title: t('feeding'),
          tabBarIcon: ({ size, color }) => <Home size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="vaccinations"
        options={{
          title: t('vaccinations'),
          tabBarIcon: ({ size, color }) => <Syringe size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: t('profile'),
          tabBarIcon: ({ size, color }) => <User size={size} color={color} />,
        }}
      />
    </Tabs>
  );
}
