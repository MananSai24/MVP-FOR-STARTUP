import { useNavigation } from '@react-navigation/native';
import React from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { useTheme } from '../contexts/ThemeContext';
import ROUTES from '../navigation/routes/ROUTES';

export function SearchBar({
  value,
  onChangeText,
  placeholder = 'Where are you going?',
}: {
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
}) {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const navigation = useNavigation();

  return (
    <Pressable
    onPress={() => navigation.navigate(ROUTES.SEARCH)}
      className={`
        flex-row items-center rounded-xl px-3 py-2
        ${isDark ? 'bg-gray-800 border border-gray-600' : 'bg-white border border-gray-300'}
      `}
      style={{
        shadowColor: '#000',
        shadowOpacity: 0.05,
        shadowRadius: 4,
        shadowOffset: { width: 0, height: 2 },
        elevation: 2, // Android shadow
      }}
    >
     
      <TextInput
        className={`flex-1 text-base ${isDark ? 'text-white' : 'text-gray-800'}`}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={isDark ? '#9ca3af' : '#9ca3af'}
      />
    </Pressable>
  );
}
