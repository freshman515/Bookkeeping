import { createRouter, createWebHashHistory } from 'vue-router'
import HomePage from '../features/home/HomePage.vue'
import MonthDashboardPage from '../features/dashboard/MonthDashboardPage.vue'
import TransactionListPage from '../features/transactions/TransactionListPage.vue'
import CategoryPage from '../features/categories/CategoryPage.vue'
import AccountPage from '../features/accounts/AccountPage.vue'
import SettingsPage from '../features/settings/SettingsPage.vue'

export const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    { path: '/', name: 'home', component: HomePage },
    { path: '/dashboard', name: 'dashboard', component: MonthDashboardPage },
    { path: '/transactions', name: 'transactions', component: TransactionListPage },
    { path: '/categories', name: 'categories', component: CategoryPage },
    { path: '/accounts', name: 'accounts', component: AccountPage },
    { path: '/settings', name: 'settings', component: SettingsPage },
  ],
})
