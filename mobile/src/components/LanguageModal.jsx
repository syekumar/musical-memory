import React from 'react'
import { Modal, View, Text, TouchableOpacity, StyleSheet, FlatList } from 'react-native'
import { useTranslation } from 'react-i18next'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { Globe, Check, X } from 'lucide-react-native'
import { SUPPORTED_LANGUAGES } from '../i18n'

export default function LanguageModal({ visible, onClose }) {
  const { i18n } = useTranslation()

  const currentCode = i18n.language || 'en'

  const handleSelect = async (lang) => {
    i18n.changeLanguage(lang.code)
    await AsyncStorage.setItem('mood_language', lang.name)
    await AsyncStorage.setItem('mood_language_code', lang.code)
    onClose()
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={styles.content}>
          <View style={styles.header}>
            <View style={styles.titleRow}>
              <Globe size={20} color="#ec4899" />
              <Text style={styles.title}>Choose Language / భాష</Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <X size={20} color="#94a3b8" />
            </TouchableOpacity>
          </View>

          <FlatList
            data={SUPPORTED_LANGUAGES}
            keyExtractor={item => item.code}
            renderItem={({ item }) => {
              const isSelected = item.code === currentCode
              return (
                <TouchableOpacity
                  activeOpacity={0.7}
                  onPress={() => handleSelect(item)}
                  style={[styles.langItem, isSelected && styles.activeLangItem]}
                >
                  <View style={styles.langLeft}>
                    <Text style={styles.flag}>{item.flag}</Text>
                    <View>
                      <Text style={[styles.nativeName, isSelected && styles.activeText]}>
                        {item.nativeName}
                      </Text>
                      <Text style={styles.englishName}>{item.name}</Text>
                    </View>
                  </View>
                  {isSelected && <Check size={18} color="#ec4899" />}
                </TouchableOpacity>
              )
            }}
          />
        </View>
      </View>
    </Modal>
  )
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    justifyContent: 'flex-end'
  },
  content: {
    backgroundColor: '#120b22',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    maxHeight: '75%',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)'
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.06)',
    marginBottom: 12
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8
  },
  title: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: 'bold'
  },
  closeBtn: {
    padding: 4
  },
  langItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    marginBottom: 8,
    borderWidth: 1,
    borderColor: 'transparent'
  },
  activeLangItem: {
    backgroundColor: 'rgba(236, 72, 153, 0.12)',
    borderColor: 'rgba(236, 72, 153, 0.3)'
  },
  langLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12
  },
  flag: {
    fontSize: 22
  },
  nativeName: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: 'bold'
  },
  activeText: {
    color: '#f472b6'
  },
  englishName: {
    color: '#64748b',
    fontSize: 11,
    marginTop: 1
  }
})
