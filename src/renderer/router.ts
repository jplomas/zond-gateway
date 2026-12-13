import { createRouter, createWebHashHistory } from 'vue-router'
import WalletLayout from '@/components/layout/WalletLayout.vue'
import HomeScreen from '@/screens/HomeScreen.vue'
import WalletScreen from '@/screens/WalletScreen.vue'
import WalletDetailScreen from '@/screens/WalletDetailScreen.vue'
import SendScreen from '@/screens/SendScreen.vue'
import HistoryScreen from '@/screens/HistoryScreen.vue'
import SettingsScreen from '@/screens/SettingsScreen.vue'
import NewWalletScreen from '@/screens/NewWalletScreen.vue'
import ImportWalletScreen from '@/screens/ImportWalletScreen.vue'
import XmssUpgradeScreen from '@/screens/XmssUpgradeScreen.vue'
import { usePasswordStore } from '@/stores/password'

const routes = [
  {
    path: '/',
    component: WalletLayout,
    children: [
      {
        path: '',
        name: 'home',
        component: HomeScreen,
      },
      {
        path: 'wallets',
        name: 'wallets',
        component: WalletScreen,
      },
      {
        path: 'wallet/:walletId',
        name: 'wallet-detail',
        component: WalletDetailScreen,
      },
      {
        path: 'send',
        name: 'send',
        component: SendScreen,
      },
      {
        path: 'history',
        name: 'history',
        component: HistoryScreen,
      },
      {
        path: 'settings',
        name: 'settings',
        component: SettingsScreen,
      },
      {
        path: 'new-wallet',
        name: 'new-wallet',
        component: NewWalletScreen,
      },
      {
        path: 'import-wallet',
        name: 'import-wallet',
        component: ImportWalletScreen,
      },
      {
        path: 'xmss-upgrade',
        name: 'xmss-upgrade',
        component: XmssUpgradeScreen,
      },
    ],
  },
]

export const router = createRouter({
  history: createWebHashHistory(),
  routes,
})

// Add navigation guard
router.beforeEach((to, _from, next) => {
  const passwordStore = usePasswordStore()

  // If the wallet is locked and trying to access any route other than home
  if (passwordStore.hasPassword && passwordStore.isLocked && to.name !== 'home') {
    // Redirect to home screen
    next({ name: 'home' })
  } else {
    // Allow navigation
    next()
  }
})
