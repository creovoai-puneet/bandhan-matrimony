import React from 'react';
import { ActivityIndicator, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { AppProvider, useApp } from './src/context/AppContext';
import { AuthScreen } from './src/screens/AuthScreen';
import { ChatScreen } from './src/screens/ChatScreen';
import { DiscoverScreen } from './src/screens/DiscoverScreen';
import { EditProfileScreen } from './src/screens/EditProfileScreen';
import { InterestsScreen } from './src/screens/InterestsScreen';
import { MessagesScreen } from './src/screens/MessagesScreen';
import { PlansScreen } from './src/screens/PlansScreen';
import { ProfileDetailScreen } from './src/screens/ProfileDetailScreen';
import { ProfileScreen } from './src/screens/ProfileScreen';
import { SafetyPrivacyScreen } from './src/screens/SafetyPrivacyScreen';
import { VerificationScreen } from './src/screens/VerificationScreen';
import { colors } from './src/theme';

type RootStackParamList = {
  MainTabs: undefined;
  ProfileDetail: { profileId: string };
  Chat: { profileId: string };
  EditProfile: undefined;
  Verification: undefined;
  Plans: undefined;
  SafetyPrivacy: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator();

function MainTabs({ navigation }: any) {
  const { pendingReceivedCount, unreadCount } = useApp();

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          height: 68,
          paddingBottom: 10,
          paddingTop: 7,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '700',
        },
        tabBarIcon: ({ color, size, focused }) => {
          let icon: keyof typeof Ionicons.glyphMap = 'compass-outline';
          if (route.name === 'Matches') {
            icon = focused ? 'sparkles' : 'sparkles-outline';
          } else if (route.name === 'Inbox') {
            icon = focused ? 'heart' : 'heart-outline';
          } else if (route.name === 'Chats') {
            icon = focused ? 'chatbubbles' : 'chatbubbles-outline';
          } else if (route.name === 'Profile') {
            icon = focused ? 'person' : 'person-outline';
          }
          return <Ionicons name={icon} size={size} color={color} />;
        },
      })}
    >
      <Tab.Screen name="Matches">
        {() => (
          <DiscoverScreen
            onOpenProfile={(profileId) =>
              navigation.navigate('ProfileDetail', { profileId })
            }
            onOpenChat={(profileId) => navigation.navigate('Chat', { profileId })}
            onOpenPlans={() => navigation.navigate('Plans')}
          />
        )}
      </Tab.Screen>

      <Tab.Screen
        name="Inbox"
        options={{
          tabBarBadge:
            pendingReceivedCount > 0 ? pendingReceivedCount : undefined,
          tabBarBadgeStyle: {
            backgroundColor: colors.primary,
            fontSize: 10,
            fontWeight: '700',
          },
        }}
      >
        {() => (
          <InterestsScreen
            onOpenProfile={(profileId) =>
              navigation.navigate('ProfileDetail', { profileId })
            }
            onOpenChat={(profileId) => navigation.navigate('Chat', { profileId })}
          />
        )}
      </Tab.Screen>

      <Tab.Screen
        name="Chats"
        options={{
          tabBarBadge: unreadCount > 0 ? unreadCount : undefined,
          tabBarBadgeStyle: {
            backgroundColor: colors.tealDark,
            fontSize: 10,
            fontWeight: '700',
          },
        }}
      >
        {() => (
          <MessagesScreen
            onOpenChat={(profileId) => navigation.navigate('Chat', { profileId })}
          />
        )}
      </Tab.Screen>

      <Tab.Screen name="Profile">
        {() => (
          <ProfileScreen
            onEditProfile={() => navigation.navigate('EditProfile')}
            onOpenVerify={() => navigation.navigate('Verification')}
            onOpenPlans={() => navigation.navigate('Plans')}
            onOpenSafety={() => navigation.navigate('SafetyPrivacy')}
          />
        )}
      </Tab.Screen>
    </Tab.Navigator>
  );
}

function RootNavigator() {
  const { ready, user } = useApp();

  if (!ready) {
    return (
      <View
        style={{
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: colors.background,
        }}
      >
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (!user) {
    return <AuthScreen />;
  }

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        <Stack.Screen name="MainTabs" component={MainTabs} />
        <Stack.Screen name="ProfileDetail">
          {({ route, navigation }) => (
            <ProfileDetailScreen
              profileId={route.params.profileId}
              onBack={() => navigation.goBack()}
              onOpenChat={(profileId) =>
                navigation.navigate('Chat', { profileId })
              }
              onOpenPlans={() => navigation.navigate('Plans')}
            />
          )}
        </Stack.Screen>
        <Stack.Screen name="Chat">
          {({ route, navigation }) => (
            <ChatScreen
              profileId={route.params.profileId}
              onBack={() => navigation.goBack()}
              onOpenProfile={(profileId) =>
                navigation.navigate('ProfileDetail', { profileId })
              }
              onOpenPlans={() => navigation.navigate('Plans')}
            />
          )}
        </Stack.Screen>
        <Stack.Screen name="EditProfile">
          {({ navigation }) => (
            <EditProfileScreen onBack={() => navigation.goBack()} />
          )}
        </Stack.Screen>
        <Stack.Screen name="Verification">
          {({ navigation }) => (
            <VerificationScreen onBack={() => navigation.goBack()} />
          )}
        </Stack.Screen>
        <Stack.Screen name="Plans">
          {({ navigation }) => (
            <PlansScreen onBack={() => navigation.goBack()} />
          )}
        </Stack.Screen>
        <Stack.Screen name="SafetyPrivacy">
          {({ navigation }) => (
            <SafetyPrivacyScreen onBack={() => navigation.goBack()} />
          )}
        </Stack.Screen>
      </Stack.Navigator>
    </NavigationContainer>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <AppProvider>
        <StatusBar style="dark" />
        <RootNavigator />
      </AppProvider>
    </SafeAreaProvider>
  );
}
