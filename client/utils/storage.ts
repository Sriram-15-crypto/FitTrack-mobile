import { Platform } from "react-native";
import * as SecureStore from "expo-secure-store";

export const saveItem = async (key: string, value: string) => {
  try {
    if (Platform.OS === "web") {
      localStorage.setItem(key, value);
      console.log(`Saved ${key} to localStorage`);
    } else {
      await SecureStore.setItemAsync(key, value);
      console.log(`Saved ${key} to SecureStore`);
    }
  } catch (error) {
    console.error("Error saving data:", error);
  }
};

export const getItem = async (key: string): Promise<string | null> => {
  try {
    if (Platform.OS === "web") {
      const value = localStorage.getItem(key);
      console.log(`Retrieved ${key} from localStorage:`, value);
      return value;
    } else {
      const value = await SecureStore.getItemAsync(key);
      console.log(`Retrieved ${key} from SecureStore:`, value);
      return value;
    }
  } catch (error) {
    console.error("Error retrieving data:", error);
    return null;
  }
};

export const deleteItem = async (key: string) => {
  try {
    if (Platform.OS === "web") {
      localStorage.removeItem(key);
      console.log(` Removed ${key} from localStorage`);
    } else {
      await SecureStore.deleteItemAsync(key);
      console.log(`Removed ${key} from SecureStore`);
    }
  } catch (error) {
    console.error("Error deleting data:", error);
  }
};
