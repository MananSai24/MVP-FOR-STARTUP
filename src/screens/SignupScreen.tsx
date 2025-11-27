// src/screens/SignupScreen.tsx
import { useNavigation } from '@react-navigation/native';
import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, Image, ScrollView, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../contexts/AuthContext';
import ROUTES from '../navigation/routes/ROUTES';

const SignupScreen = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const navigation = useNavigation();
  const { register } = useAuth();

  const handleSignup = async () => {
    if (!email || !password || !phone) {
      Alert.alert('Error', 'Please fill all required fields');
      return;
    }
    try {
      await register(email, password, phone);
      Alert.alert('Success', 'Registered successfully!');
      navigation.navigate(ROUTES.HOME);
    } catch (error) {
      Alert.alert('Error', error.response?.data?.message || 'Registration failed');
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

        <Text className="text-lg font-semibold mb-2">Sign Up</Text>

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

        <View className="flex-row items-center border border-gray-300 rounded-md px-3 py-3 mb-4">
          <Text className="mr-2 text-lg text-gray-700">📞</Text>
          <TextInput
            placeholder="Enter phone number"
            placeholderTextColor="#999"
            keyboardType="phone-pad"
            value={phone}
            onChangeText={setPhone}
            className="flex-1 text-base text-black"
          />
        </View>

        <TouchableOpacity
          onPress={handleSignup}
          className={`rounded-full py-3 ${email && password && phone ? 'bg-black' : 'bg-gray-300'}`}
        >
          <Text className="text-center text-white font-medium">Sign Up</Text>
        </TouchableOpacity>

        <Text className="text-center text-gray-600 text-sm mt-4">
          Already have an account?{' '}
          <Text className="text-blue-500" onPress={() => navigation.navigate(ROUTES.LOGIN)}>Login</Text>
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
};

export default SignupScreen;