import React from 'react'
import { View, StyleSheet, Platform } from 'react-native'
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs'
import { Home, Camera, Disc, Heart, Settings } from 'lucide-react-native'
import { useTranslation } from 'react-i18next'

import HomeScreen from '../screens/HomeScreen'
import ScanScreen from '../screens/ScanScreen'
import PlaylistScreen from '../screens/PlaylistScreen'
import FavoritesScreen from '../screens/FavoritesScreen'
import SettingsScreen from '../screens/SettingsScreen'

const Tab = createBottomTabNavigator()

export default function AppNavigator() {
  const { t } = useTranslation()

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarStyle: styles.tabBar,
        tabBarActiveTintColor: '#ec4899',
        tabBarInactiveTintColor: '#64748b',
        tabBarLabelStyle: styles.tabLabel,
        tabBarHideOnKeyboard: true
      }}
    >
      <Tab.Screen
        name="Home"
        component={HomeScreen}
        options={{
          tabBarLabel: t('nav.home', 'Home'),
          tabBarIcon: ({ color, size }) => <Home size={20} color={color} />
        }}
      />
      <Tab.Screen
        name="Scan"
        component={ScanScreen}
        options={{
          tabBarLabel: t('nav.scanMood', 'Scan Mood'),
          tabBarIcon: ({ color, size }) => <Camera size={20} color={color} />
        }}
      />
      <Tab.Screen
        name="Playlists"
        component={PlaylistScreen}
        options={{
          tabBarLabel: t('nav.recommended', 'Playlists'),
          tabBarIcon: ({ color, size }) => <Disc size={20} color={color} />
        }}
      />
      <Tab.Screen
        name="Favorites"
        component={FavoritesScreen}
        options={{
          tabBarLabel: t('nav.favorites', 'Favorites'),
          tabBarIcon: ({ color, size }) => <Heart size={20} color={color} />
        }}
      />
      <Tab.Screen
        name="Settings"
        component={SettingsScreen}
        options={{
          tabBarLabel: t('nav.settings', 'Settings'),
          tabBarIcon: ({ color, size }) => <Settings size={20} color={color} />
        }}
      />
    </Tab.Navigator>
  )
}

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: '#0d071a',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.08)',
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: Platform.OS === 'ios' ? 82 : 64,
    paddingBottom: Platform.OS === 'ios' ? 24 : 8,
    paddingTop: 8,
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.3,
    shadowRadius: 8
  },
  tabLabel: {
    fontSize: 10,
    fontWeight: 'bold',
    marginTop: 2
  }
})
