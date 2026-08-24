import React from 'react'
import { StyleSheet, View } from 'react-native'
import { NavigationContainer } from '@react-navigation/native'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { StatusBar } from 'expo-status-bar'

import './src/i18n'
import { AuthProvider } from './src/context/AuthContext'
import { PlayerProvider } from './src/context/PlayerContext'
import AppNavigator from './src/navigation/AppNavigator'
import MobilePlayer from './src/components/MobilePlayer'

export default function App() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <PlayerProvider>
          <NavigationContainer>
            <View style={styles.container}>
              <StatusBar style="light" />
              <AppNavigator />
              <MobilePlayer />
            </View>
          </NavigationContainer>
        </PlayerProvider>
      </AuthProvider>
    </SafeAreaProvider>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0a0614'
  }
})
