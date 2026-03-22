<template>
  <div class="settings-page">
    <div class="page-header">
      <h2>系统设置</h2>
      <p>配置系统参数</p>
    </div>

    <a-card>
      <a-tabs v-model:activeKey="activeTab">
        <a-tab-pane key="basic" tab="基本设置">
          <a-form layout="vertical">
            <a-form-item label="系统名称">
              <a-input v-model:value="settings.systemName" />
            </a-form-item>
            <a-form-item label="系统描述">
              <a-textarea v-model:value="settings.systemDesc" :rows="3" />
            </a-form-item>
            <a-form-item>
              <a-button type="primary" @click="saveSettings">保存设置</a-button>
            </a-form-item>
          </a-form>
        </a-tab-pane>
        <a-tab-pane key="security" tab="安全设置">
          <a-form layout="vertical">
            <a-form-item label="会话超时">
              <a-select v-model:value="settings.timeout" style="width: 200px">
                <a-select-option :value="30">30分钟</a-select-option>
                <a-select-option :value="60">1小时</a-select-option>
                <a-select-option :value="120">2小时</a-select-option>
              </a-select>
            </a-form-item>
            <a-form-item>
              <a-button type="primary" @click="saveSettings">保存设置</a-button>
            </a-form-item>
          </a-form>
        </a-tab-pane>
        <a-tab-pane key="notification" tab="通知设置">
          <a-form layout="vertical">
            <a-form-item label="邮件通知">
              <a-switch v-model:checked="settings.emailNotify" />
            </a-form-item>
            <a-form-item label="短信通知">
              <a-switch v-model:checked="settings.smsNotify" />
            </a-form-item>
            <a-form-item>
              <a-button type="primary" @click="saveSettings">保存设置</a-button>
            </a-form-item>
          </a-form>
        </a-tab-pane>
      </a-tabs>
    </a-card>
  </div>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { message } from 'ant-design-vue'

const activeTab = ref('basic')
const settings = reactive({
  systemName: '芮柠网络后台',
  systemDesc: 'SaaS活动营销管理系统',
  timeout: 60,
  emailNotify: true,
  smsNotify: false
})

const saveSettings = () => {
  message.success('设置已保存')
}
</script>

<style scoped>
.settings-page { padding: 24px; }
.page-header { margin-bottom: 24px; }
.page-header h2 { font-size: 24px; font-weight: 600; margin-bottom: 8px; }
.page-header p { color: #999; }
</style>
