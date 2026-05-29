<template>
  <div style="height:100vh;display:flex;align-items:center;justify-content:center;background:linear-gradient(135deg,#1a1a2e,#16213e)">
    <div style="width:400px;padding:40px;background:white;border-radius:12px;box-shadow:0 20px 60px rgba(0,0,0,0.3)">
      <h2 style="text-align:center;margin-bottom:8px;color:#1a1a2e">优智创拓客系统</h2>
      <p style="text-align:center;color:#888;margin-bottom:28px;font-size:13px">Web管理后台</p>
      <a-form :model="form" @finish="onLogin">
        <a-form-item name="username" :rules="[{required:true,message:'请输入用户名'}]">
          <a-input v-model:value="form.username" placeholder="用户名" size="large" />
        </a-form-item>
        <a-form-item name="password" :rules="[{required:true,message:'请输入密码'}]">
          <a-input-password v-model:value="form.password" placeholder="密码" size="large" />
        </a-form-item>
        <a-form-item>
          <a-button type="primary" html-type="submit" size="large" block :loading="loading" style="height:44px">登 录</a-button>
        </a-form-item>
      </a-form>
      <p style="text-align:center;color:#ccc;font-size:12px">密码由开发方管理，不可自行修改</p>
    </div>
  </div>
</template>

<script setup>
import { reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { message } from 'ant-design-vue'

const router = useRouter()
const loading = ref(false)
const form = reactive({ username: '', password: '' })

const onLogin = async () => {
  loading.value = true
  try {
    const response = await fetch('http://localhost:3000/auth/web-login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: form.username, password: form.password })
    })
    const data = await response.json()
    loading.value = false
    if (response.ok) {
      localStorage.setItem('token', data.access_token)
      localStorage.setItem('user', JSON.stringify(data.user))
      message.success('登录成功')
      if (data.user.role === 'super_admin') router.push('/tenants')
      else router.push('/dashboard')
    } else {
      message.error(data.message || '登录失败')
    }
  } catch (error) {
    loading.value = false
    message.error('网络错误，请检查后端服务')
  }
}
</script>
