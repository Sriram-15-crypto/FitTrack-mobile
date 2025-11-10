import { useState } from 'react';
import { Platform, Alert, KeyboardAvoidingView, ScrollView, TextInput } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { Box } from '@/components/ui/box';
import { Text } from '@/components/ui/text';
import { Button, ButtonText } from '@/components/ui/button';
import { useRouter } from 'expo-router';
import { Pressable } from '@/components/ui/pressable';

export default function RegisterScreen() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const BACKEND_URL =
    Platform.OS === 'web' ? 'http://localhost:5000' : 'http://192.168.1.10:5000';

  const handleRegister = async () => {
    if (!name || !email || !password) {
      return Alert.alert('Validation Error', 'All fields are required');
    }

    try {
      setLoading(true);
      const response = await fetch(`${BACKEND_URL}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password }),
      });

      const data = await response.json();
      setLoading(false);

      if (!response.ok) {
        return Alert.alert('Registration Failed', data.message || 'Something went wrong');
      }

      await SecureStore.setItemAsync('token', data.token);
      await SecureStore.setItemAsync('refreshToken', data.refreshToken);

      Alert.alert('Registration Successful', `Welcome, ${data.name}`);
      router.push('/screens/login');
    } catch (error) {
      setLoading(false);
      console.error(error);
      Alert.alert('Network Error', 'Failed to connect to the server');
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
      <ScrollView contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled">
        <Box className="flex-1 bg-background-300 justify-center items-center px-6 py-12">
          <Box className="bg-white w-full max-w-md p-8 rounded-2xl shadow-md">
            <Text className="text-3xl font-bold text-center mb-6 text-primary-500">
              NXG FitTrack
            </Text>
            <Text className="text-lg mb-6 text-center text-gray-600">
              Create a new account
            </Text>

            <TextInput
              placeholder="Name"
              value={name}
              onChangeText={setName}
              autoCapitalize="words"
              className="mb-4 p-3 border border-gray-300 rounded-xl"
            />
            <TextInput
              placeholder="Email"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              className="mb-4 p-3 border border-gray-300 rounded-xl"
            />
            <TextInput
              placeholder="Password"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              className="mb-6 p-3 border border-gray-300 rounded-xl"
            />

            <Button
              onPress={handleRegister}
              className={`py-3 rounded-xl ${loading ? 'bg-gray-400' : 'bg-primary-500'}`}
              disabled={loading}
            >
              <ButtonText className="text-white text-lg font-semibold">
                {loading ? 'Registering...' : 'Sign Up'}
              </ButtonText>
            </Button>

          </Box>
        </Box>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
