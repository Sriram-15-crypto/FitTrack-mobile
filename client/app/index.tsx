import React from 'react';
import { Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { Box } from '@/components/ui/box';
import { Text } from '@/components/ui/text';
import { Button, ButtonText } from '@/components/ui/button';
import { getItem } from '@/utils/storage';

type User = {
  id: string;
  name: string;
  email: string;
};

const BACKEND_URL =
  Platform.OS === 'android' ? 'http://10.0.2.2:5000' : 'http://localhost:5000';

export default function Home() {
  const router = useRouter();
  const [checkingAuth, setCheckingAuth] = React.useState(true);
  const [isAuthenticated, setIsAuthenticated] = React.useState(false);

  const fetchCurrentUser = async () => {
    try {
      const token = await getItem('token');
      if (!token) {
        console.log('No token found — show login/signup options');
        setCheckingAuth(false);
        return;
      }

      console.log('Fetching current user from /me endpoint');
      const res = await fetch(`${BACKEND_URL}/api/users/me`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!res.ok) {
        throw new Error(`HTTP ${res.status}: Failed to fetch user`);
      }

      const data: User = await res.json();
      console.log('Current user data:', data);

      setIsAuthenticated(true);
      router.replace('/workouts');
    } catch (err) {
      console.error('Fetch current user error:', err);
      setCheckingAuth(false);
    }
  };

  React.useEffect(() => {
    fetchCurrentUser();
  }, []);

  // Show loading while checking
  if (checkingAuth && !isAuthenticated) {
    return (
      <Box className="flex-1 justify-center items-center">
        <Text>Loading...</Text>
      </Box>
    );
  }

  return (
    <Box className="flex-1 justify-center items-center space-y-5">
      <Text className="text-2xl font-bold mb-6">Welcome to FitTrack!</Text>

      <Button
        className="w-40 bg-blue-500"
        onPress={() => router.push('/screens/login')}
      >
        <ButtonText>Login</ButtonText>
      </Button>

      <Button
        className="w-40 bg-green-500"
        onPress={() => router.push('/screens/register')}
      >
        <ButtonText>Sign Up</ButtonText>
      </Button>
    </Box>
  );
}
