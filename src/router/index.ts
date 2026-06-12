import { createRouter, createWebHashHistory } from 'vue-router'

const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    {
      path: '/',
      redirect: '/events'
    },
    {
      path: '/events',
      name: 'events',
      component: () => import('@/views/EventManagement.vue'),
      meta: { title: '项目管理' }
    },
    {
      path: '/check-in',
      name: 'check-in',
      component: () => import('@/views/CheckIn.vue'),
      meta: { title: '检录管理' }
    },
    {
      path: '/scores',
      name: 'scores',
      component: () => import('@/views/ScoreEntry.vue'),
      meta: { title: '成绩录入' }
    },
    {
      path: '/ranking',
      name: 'ranking',
      component: () => import('@/views/RankingPublish.vue'),
      meta: { title: '排名发布' }
    },
    {
      path: '/exceptions',
      name: 'exceptions',
      component: () => import('@/views/ExceptionHandling.vue'),
      meta: { title: '异常处理' }
    }
  ]
})

export default router
