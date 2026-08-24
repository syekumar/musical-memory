import React, { useState } from 'react'
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  Platform,
  Alert
} from 'react-native'
import { Settings as SettingsIcon, Globe, Shield, User, Info, Smartphone } from 'lucide-react-native'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../context/AuthContext'
import { BASE_API_URL } from '../api/client'
import LanguageModal from '../components/LanguageModal'
import { SUPPORTED_LANGUAGES } from '../i18n'

export default function SettingsScreen() {
  const { t, i18n } = useTranslation()
  const { user, logout } = useAuth()
  const [langModalVisible, setLangModalVisible] = useState(false)

  const currentCode = i18n.language || 'en'
  const currentLang = SUPPORTED_LANGUAGES.find(l => l.code === currentCode) || SUPPORTED_LANGUAGES[0]

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.header}>
          <SettingsIcon size={24} color="#ec4899" />
          <Text style={styles.title}>{t('nav.settings', 'Settings')}</Text>
        </View>
        <Text style={styles.subtitle}>Preferences & Configuration</Text>

        {/* 1. Language Card */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Globe size={18} color="#ec4899" />
            <Text style={styles.cardTitle}>Application UI Language</Text>
          </View>
          <Text style={styles.cardDesc}>Choose your preferred native language</Text>

          <TouchableOpacity
            onPress={() => setLangModalVisible(true)}
            style={styles.langSelectorRow}
          >
            <View style={styles.langLeft}>
              <Text style={styles.flag}>{currentLang.flag}</Text>
              <View>
                <Text style={styles.langName}>{currentLang.nativeName} ({currentLang.name})</Text>
                <Text style={styles.langCode}>Active Code: {currentLang.code}</Text>
              </View>
            </View>
            <Text style={styles.changeBtnText}>Change</Text>
          </TouchableOpacity>
        </View>

        {/* 2. User Info */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <User size={18} color="#a855f7" />
            <Text style={styles.cardTitle}>User Session</Text>
          </View>
          <Text style={styles.cardDesc}>Logged in as {user?.name || 'Guest User'}</Text>
          <Text style={styles.infoText}>Email: {user?.email || 'guest@moodmusic.ai'}</Text>
          <Text style={styles.infoText}>Role: {user?.role || 'Guest'}</Text>
        </View>

        {/* 3. API & Server Details */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Smartphone size={18} color="#3b82f6" />
            <Text style={styles.cardTitle}>Backend Server Connection</Text>
          </View>
          <Text style={styles.cardDesc}>Expo Mobile API Host</Text>
          <View style={styles.apiBox}>
            <Text style={styles.apiText}>{BASE_API_URL}</Text>
          </View>
        </View>

        <View style={{ height: 120 }} />
      </ScrollView>

      <LanguageModal
        visible={langModalVisible}
        onClose={() => setLangModalVisible(false)}
      />
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#0a0614',
    paddingTop: Platform.OS === 'android' ? 30 : 0
  },
  container: {
    padding: 16
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10
  },
  title: {
    color: '#ffffff',
    fontSize: 22,
    fontWeight: 'bold'
  },
  subtitle: {
    color: '#94a3b8',
    fontSize: 12,
    marginTop: 4,
    marginBottom: 16
  },
  card: {
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    marginBottom: 14
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4
  },
  cardTitle: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: 'bold'
  },
  cardDesc: {
    color: '#94a3b8',
    fontSize: 12,
    marginBottom: 12
  },
  langSelectorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(236, 72, 153, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(236, 72, 153, 0.25)',
    padding: 12,
    borderRadius: 14
  },
  langLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10
  },
  flag: {
    fontSize: 20
  },
  langName: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: 'bold'
  },
  langCode: {
    color: '#64748b',
    fontSize: 10,
    marginTop: 1
  },
  changeBtnText: {
    color: '#f472b6',
    fontSize: 12,
    fontWeight: 'bold'
  },
  infoText: {
    color: '#cbd5e1',
    fontSize: 12,
    marginTop: 4
  },
  apiBox: {
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)'
  },
  apiText: {
    color: '#38bdf8',
    fontSize: 11,
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace'
  }
})
