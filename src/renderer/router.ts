import { createRouter, createWebHashHistory } from 'vue-router'
import WalletLayout from '@/components/layout/WalletLayout.vue'
import HomeScreen from '@/screens/HomeScreen.vue'
import WalletScreen from '@/screens/WalletScreen.vue'
import WalletDetailScreen from '@/screens/WalletDetailScreen.vue'
import SendScreen from '@/screens/SendScreen.vue'
import HistoryScreen from '@/screens/HistoryScreen.vue'
import SettingsScreen from '@/screens/SettingsScreen.vue'
import NewWalletScreen from '@/screens/NewWalletScreen.vue'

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
    ],
  },
]

export const router = createRouter({
  history: createWebHashHistory(),
  routes,
})
