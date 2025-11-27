 // src/screens/LoginScreen.tsx
import { useNavigation } from '@react-navigation/native';
import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, Image, ScrollView, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../contexts/AuthContext';
import ROUTES from '../navigation/routes/ROUTES';

const LoginScreen = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const navigation = useNavigation();
  const { login } = useAuth();

  const handleLogin = async () => {
    if (!email || !password) {
      Alert.alert('Error', 'Please fill all fields');
      return;
    }
    try {
      await login(email, password);
      Alert.alert('Success', 'Logged in successfully!');
      // navigation.navigate(ROUTES.HOME);
    } catch (error) {
      Alert.alert('Error', error.response?.data?.message || 'Login failed');
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-white">
      <ScrollView contentContainerStyle={{ flexGrow: 1 }} className="px-4 pt-4">
        <TouchableOpacity className="mb-4" onPress={() => navigation.goBack()}>
          <Text className="text-lg">{'←'}</Text>
        </TouchableOpacity>

        <View className="items-center mb-6">
          <Image
            source={{ uri: 'https://cdn-icons-png.flaticon.com/128/10062/10062475.png' }}
            className="w-16 h-16"
            resizeMode="contain"
          />
        </View>

        <Text className="text-lg font-semibold mb-2">Login</Text>

        <View className="flex-row items-center border border-gray-300 rounded-md px-3 py-3 mb-4">
          <Text className="mr-2 text-lg text-gray-700">@</Text>
          <TextInput
            placeholder="Enter your email"
            placeholderTextColor="#999"
            keyboardType="email-address"
            autoCapitalize="none"
            value={email}
            onChangeText={setEmail}
            className="flex-1 text-base text-black"
          />
        </View>

        <View className="flex-row items-center border border-gray-300 rounded-md px-3 py-3 mb-4">
          <Text className="mr-2 text-lg text-gray-700">🔒</Text>
          <TextInput
            placeholder="Enter password"
            placeholderTextColor="#999"
            secureTextEntry
            value={password}
            onChangeText={setPassword}
            className="flex-1 text-base text-black"
          />
        </View>

        <TouchableOpacity
          onPress={handleLogin}
          className={`rounded-full py-3 ${email && password ? 'bg-black' : 'bg-gray-300'}`}
        >
          <Text className="text-center text-white font-medium">Login</Text>
        </TouchableOpacity>

        <Text className="text-center text-gray-600 text-sm mt-4">
          Don't have an account?{' '}
          <Text className="text-blue-500" onPress={() => navigation.navigate(ROUTES.SIGNUP)}>Sign Up</Text>
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
};

export default LoginScreen;