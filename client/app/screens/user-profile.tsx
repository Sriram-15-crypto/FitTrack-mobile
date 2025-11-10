import React, { useEffect, useState } from "react";
import { Alert, ScrollView, Platform, KeyboardAvoidingView, ActivityIndicator } from "react-native";
import { Box } from "@/components/ui/box";
import { Text } from "@/components/ui/text";
import { Button, ButtonText } from "@/components/ui/button";
import { Input, InputField } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { getItem, saveItem } from "@/utils/storage";
import { VStack } from "@/components/ui/vstack";
import { HStack } from "@/components/ui/hstack";
import { CheckIcon, EditIcon, Icon, SettingsIcon } from "@/components/ui/icon";
import { Avatar, AvatarBadge, AvatarFallbackText } from "@/components/ui/avatar";
import { Divider } from "@/components/ui/divider";
import { View } from "@/components/Themed";
import { Pressable } from "@/components/ui/pressable";

interface UserProfile {
  message: string;
  _id: string;
  name: string;
  email: string;
  weight?: number;
  height?: number;
}

const BACKEND_URL = Platform.OS === "web" ? "http://localhost:5000" : "http://192.168.1.10:5000";

export default function ProfileScreen() {
  const [userId, setUserId] = useState("");
  const [name, setName] = useState("");
  const [weight, setWeight] = useState("");
  const [height, setHeight] = useState("");
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const token = await getItem("token");
        if (!token) {
          Alert.alert("Error", "Please log in again.");
          return;
        }

        const res = await fetch(`${BACKEND_URL}/api/users/me`, {
          headers: { Authorization: `Bearer ${token}` },
        });

        const data: UserProfile = await res.json();
        if (!res.ok) throw new Error(data.message || "Failed to fetch profile");

        setUserId(data._id || "");
        setName(data.name || "");
        setEmail(data.email || "");
        setWeight(String(data.weight ?? ""));
        setHeight(String(data.height ?? ""));
      } catch (err) {
        console.error("Fetch profile error:", err);
        Alert.alert("Error", (err as Error).message || "Failed to load profile");
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, []);

  const handleUpdate = async () => {
    try {
      setSaving(true);
      const token = await getItem("token");

      if (!token || !userId) {
        Alert.alert("Error", "Please log in again.");
        return;
      }

      const res = await fetch(`${BACKEND_URL}/api/users/${userId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name,
          weight: Number(weight),
          height: Number(height),
        }),
      });

      const data: UserProfile = await res.json();
      if (!res.ok) throw new Error(data.message || "Update failed");

      await saveItem("userName", data.name);
      Alert.alert("Success", "Profile updated successfully!");
    } catch (err) {
      console.error("Update profile error:", err);
      Alert.alert("Error", (err as Error).message || "Failed to update profile");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <View className="flex-1 bg-gray-50 justify-center items-center">
        <Spinner size="large" />
        <Text className="mt-2 text-gray-600">Loading profile...</Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled">
        <Box className="flex-1 bg-gray-50 p-6">
          <Box className="bg-white w-full p-8 rounded-2xl shadow-sm border border-gray-200">
            <Text className="text-3xl font-bold text-center mb-6 text-primary-600">My Profile</Text>

            <Text className="text-lg text-center mb-8 text-gray-500">
              Update your personal information
            </Text>

            <VStack className="space-y-6">
              <VStack className="space-y-2">
                <Text className="text-sm font-medium text-gray-700">Name</Text>
                <Input variant="outline" className="border-gray-300 rounded-lg">
                  <InputField
                    value={name}
                    onChangeText={setName}
                    placeholder="Enter your name"
                  />
                </Input>
              </VStack>

              <VStack className="space-y-2">
                <Text className="text-sm font-medium text-gray-700">Email</Text>
                <Input variant="outline" className="border-gray-300 rounded-lg bg-gray-100">
                  <InputField
                    value={email}
                    editable={false}
                    placeholder="Email"
                  />
                </Input>
              </VStack>

              <VStack className="space-y-2">
                <Text className="text-sm font-medium text-gray-700">Weight (kg)</Text>
                <Input variant="outline" className="border-gray-300 rounded-lg">
                  <InputField
                    value={weight}
                    onChangeText={setWeight}
                    keyboardType="numeric"
                    placeholder="Enter weight in kg"
                  />
                </Input>
              </VStack>

              <VStack className="space-y-2">
                <Text className="text-sm font-medium text-gray-700">Height (cm)</Text>
                <Input variant="outline" className="border-gray-300 rounded-lg">
                  <InputField
                    value={height}
                    onChangeText={setHeight}
                    keyboardType="numeric"
                    placeholder="Enter height in cm"
                  />
                </Input>
              </VStack>

              <Button
                onPress={handleUpdate}
                disabled={saving}
                className={`mt-4 rounded-lg ${saving ? 'bg-gray-400' : 'bg-primary-600'}`}
              >
                {saving ? (
                  <Spinner color="$white" />
                ) : (
                  <ButtonText className="text-white font-semibold">Update Profile</ButtonText>
                )}
              </Button>
            </VStack>
          </Box>
        </Box>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}