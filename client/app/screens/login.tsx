import { useState } from 'react';
import { Platform, Alert, KeyboardAvoidingView, ScrollView } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { Box } from '@/components/ui/box';
import { Text } from '@/components/ui/text';
import { Button, ButtonText } from '@/components/ui/button';
import { useRouter } from 'expo-router';
import { TextInput } from 'react-native';
import { Pressable } from '@/components/ui/pressable';
import { getItem, saveItem } from '@/utils/storage';

export default function LoginScreen() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const BACKEND_URL =
    Platform.OS === 'web' ? 'http://localhost:5000' : 'http://192.168.1.10:5000';

const handleLogin = async () => {
  if (!email || !password) {
    return Alert.alert('Validation Error', 'Email and password are required');
  }

  try {
    setLoading(true);
    console.log("🔹 Sending login request to:", `${BACKEND_URL}/api/auth/login`);

    const response = await fetch(`${BACKEND_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });

    const data = await response.json();
    setLoading(false);
    console.log("🔹 Login response:", data);

    if (!response.ok) {
      return Alert.alert('Login Failed', data.message || 'Something went wrong');
    }

try {
  console.log("🔹 Attempting to store tokens...");
  await saveItem("token", data.token);
  await saveItem("refreshToken", data.refreshToken);

  const tokenCheck = await getItem("token");
  const refreshCheck = await getItem("refreshToken");
} catch (err) {
  Alert.alert("Error", "Unable to save login credentials");
}
    Alert.alert('Login Successful', `Welcome, ${data.name}`);
    router.push('/workouts');
  } catch (error) {
    setLoading(false);
    console.error(" Network Error:", error);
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
              Sign in to your account
            </Text>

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
              onPress={handleLogin}
              className={`py-3 rounded-xl ${loading ? 'bg-gray-400' : 'bg-primary-500'}`}
              disabled={loading}
            >
              <ButtonText className="text-white text-lg font-semibold">
                {loading ? 'Logging in...' : 'Login'}
              </ButtonText>
            </Button>

          </Box>
        </Box>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
