<template>
  <div class="settings-page">
    <div class="page-header">
      <div>
        <h2>系统设置</h2>
        <p>配置系统参数和返现比例</p>
      </div>
    </div>

    <a-row :gutter="16">
      <a-col :span="12">
        <a-card title="返现设置" class="settings-card">
          <a-form :model="rebateForm" layout="vertical">
            <a-form-item label="返现功能开关">
              <a-switch v-model:checked="rebateForm.enabled" @change="handleRebateSettingChange" />
            </a-form-item>
            <a-form-item label="邀请人返现比例">
              <a-input-number
                v-model:value="rebateForm.inviter_rebate_rate"
                :min="0"
                :max="1"
                :step="0.01"
                style="width: 100%"
                @change="handleRebateSettingChange"
              />
              <div class="form-help">订单支付后，邀请人获得的比例（如 0.05 表示 5%）</div>
            </a-form-item>
            <a-form-item label="被邀请人返现比例">
              <a-input-number
                v-model:value="rebateForm.user_rebate_rate"
                :min="0"
                :max="1"
                :step="0.01"
                style="width: 100%"
                @change="handleRebateSettingChange"
              />
              <div class="form-help">新用户首单获得的返现比例（如 0.02 表示 2%）</div>
            </a-form-item>
            <a-form-item>
              <a-button type="primary" @click="saveRebateSettings" :loading="saving">
                保存返现设置
              </a-button>
            </a-form-item>
          </a-form>
        </a-card>
      </a-col>

      <a-col :span="12">
        <a-card title="员工推广佣金设置" class="settings-card">
          <a-form :model="commissionForm" layout="vertical">
            <a-form-item label="默认佣金比例">
              <a-input-number
                v-model:value="commissionForm.rate"
                :min="0"
                :max="1"
                :step="0.01"
                style="width: 100%"
                @change="handleCommissionSettingChange"
              />
              <div class="form-help">员工每成交一笔订单获得的比例（如 0.05 表示 5%）</div>
            </a-form-item>
            <a-form-item>
              <a-button type="primary" @click="saveCommissionSettings" :loading="savingCommission">
                保存佣金设置
              </a-button>
            </a-form-item>
          </a-form>
        </a-card>
      </a-col>
    </a-row>

    <a-card title="当前设置预览" class="settings-card" style="margin-top: 16px">
      <a-descriptions bordered :column="2">
        <a-descriptions-item label="返现功能">
          <a-tag :color="rebateForm.enabled ? 'green' : 'red'">
            {{ rebateForm.enabled ? '已开启' : '已关闭' }}
          </a-tag>
        </a-descriptions-item>
        <a-descriptions-item label="邀请人返现比例">
          {{ (rebateForm.inviter_rebate_rate * 100).toFixed(1) }}%
        </a-descriptions-item>
        <a-descriptions-item label="被邀请人返现比例">
          {{ (rebateForm.user_rebate_rate * 100).toFixed(1) }}%
        </a-descriptions-item>
        <a-descriptions-item label="员工佣金比例">
          {{ (commissionForm.rate * 100).toFixed(1) }}%
        </a-descriptions-item>
      </a-descriptions>
    </a-card>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { message } from 'ant-design-vue'

const rebateForm = reactive({
  enabled: true,
  inviter_rebate_rate: 0.05,
  user_rebate_rate: 0.02
})

const commissionForm = reactive({
  rate: 0.05
})

const saving = ref(false)
const savingCommission = ref(false)

const loadRebateSettings = async () => {
  try {
    const response = await fetch('http://localhost:3000/rebate/settings')
    if (response.ok) {
      const data = await response.json()
      rebateForm.enabled = data.enabled ?? true
      rebateForm.inviter_rebate_rate = data.inviter_rebate_rate ?? 0.05
      rebateForm.user_rebate_rate = data.user_rebate_rate ?? 0.02
    }
  } catch (error) {
    console.error('加载返现设置失败:', error)
  }
}

const loadCommissionSettings = async () => {
  try {
    const token = localStorage.getItem('token')
    const response = await fetch('http://localhost:3000/staff-stats/settings', {
      headers: token ? { 'Authorization': `Bearer ${token}` } : {}
    })
    if (response.ok) {
      const data = await response.json()
      commissionForm.rate = data.rate ?? 0.05
    }
  } catch (error) {
    console.error('加载佣金设置失败:', error)
  }
}

const saveRebateSettings = async () => {
  saving.value = true
  try {
    const token = localStorage.getItem('token')
    const response = await fetch('http://localhost:3000/rebate/settings', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify(rebateForm)
    })
    if (response.ok) {
      message.success('返现设置保存成功')
    } else {
      message.error('保存失败')
    }
  } catch (error) {
    message.error('保存失败: ' + error.message)
  } finally {
    saving.value = false
  }
}

const saveCommissionSettings = async () => {
  savingCommission.value = true
  try {
    const token = localStorage.getItem('token')
    const response = await fetch('http://localhost:3000/staff-stats/settings', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify(commissionForm)
    })
    if (response.ok) {
      message.success('佣金设置保存成功')
    } else {
      message.error('保存失败')
    }
  } catch (error) {
    message.error('保存失败: ' + error.message)
  } finally {
    savingCommission.value = false
  }
}

const handleRebateSettingChange = () => {
  console.log('返现设置已修改')
}

const handleCommissionSettingChange = () => {
  console.log('佣金设置已修改')
}

onMounted(() => {
  loadRebateSettings()
  loadCommissionSettings()
})
</script>

<style scoped>
.settings-page { padding: 24px; }
.page-header { margin-bottom: 24px; }
.page-header h2 { font-size: 24px; font-weight: 600; margin-bottom: 8px; }
.page-header p { color: #999; font-size: 14px; }
.settings-card { margin-bottom: 16px; }
.form-help { font-size: 12px; color: #999; margin-top: 4px; }
</style>