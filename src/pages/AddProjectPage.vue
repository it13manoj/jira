<template>
  <q-page class="q-pa-lg bg-slate-900 text-white min-h-screen">
    <!-- Header -->
    <div class="row items-center justify-between q-mb-lg">
      <div>
        <h1 class="text-h4 text-weight-bold q-ma-none text-white">{{
          isEditing ? 'Edit Project' : 'Create Project'
        }}</h1>
        <p class="text-caption text-grey-4 q-mb-none"
          >Configure your project details, workflow, and access lead.</p
        >
      </div>
      <q-btn
        outline
        color="grey-4"
        label="Cancel"
        to="/projects"
        class="rounded-btn"
        no-caps
      />
    </div>

    <!-- Form Container Card -->
    <q-card class="bg-slate-800 border-glass rounded-card q-pa-md">
      <div v-if="!isEditing" class="q-mb-md">
        <q-btn-toggle
          v-model="creationMode"
          spread
          no-caps
          unelevated
          toggle-color="primary"
          color="slate-900"
          text-color="grey-4"
          class="rounded-btn border-glass"
          :options="[
            { label: 'Manual Project Setup', value: 'manual', icon: 'edit_note' },
            { label: 'Sync from Jira Project ID', value: 'jira', icon: 'cloud_sync' }
          ]"
        />
      </div>

      <q-form
        v-if="!isEditing && creationMode === 'jira'"
        @submit.prevent="handleJiraSync"
        class="q-gutter-y-md"
      >
        <div class="row items-center justify-between q-pa-sm rounded-borders bg-slate-900 border-glass">
          <div class="text-caption">
            <div v-if="hasSavedJiraToken && jiraConfigForm.jiraSiteUrl" class="text-positive">
              <q-icon name="check_circle" size="14px" class="q-mr-xs" />
              Connected: <strong>{{ jiraConfigForm.jiraSiteUrl }}</strong> ({{ jiraConfigForm.jiraEmail }})
            </div>
            <div v-else class="text-warning">
              <q-icon name="warning" size="14px" class="q-mr-xs" />
              Jira URL, Email &amp; API Token are not configured yet for your Manager login.
            </div>
          </div>
          <q-btn
            flat
            dense
            no-caps
            color="info"
            icon="settings"
            :label="hasSavedJiraToken ? 'Edit Jira Details' : 'Add Jira Details'"
            @click="openJiraConfigModal"
          />
        </div>

        <div class="row q-col-gutter-md">
          <div class="col-12 col-md-6">
            <div class="text-caption text-weight-medium text-grey-3 q-mb-xs">
              Jira Project ID or Key <span class="text-negative">*</span>
            </div>
            <q-input
              v-model="jiraSyncForm.jiraProjectId"
              dark
              outlined
              dense
              placeholder="e.g. 10001 or KAN"
              :rules="[val => !!val?.trim() || 'Jira Project ID or Key is required']"
              class="custom-field"
            />
          </div>

          <div class="col-12 col-md-6">
            <div class="text-caption text-weight-medium text-grey-3 q-mb-xs">
              Assign Team Lead <span class="text-negative">*</span>
            </div>
            <q-select
              v-model="jiraSyncForm.leadUserId"
              :options="userOptions"
              dark
              outlined
              dense
              emit-value
              map-options
              :rules="[val => !!val || 'Team Lead assignment is required']"
              class="custom-field"
            />
          </div>
        </div>

        <div v-if="isAdminUser" class="row q-col-gutter-md">
          <div class="col-12 col-md-6">
            <div class="text-caption text-weight-medium text-grey-3 q-mb-xs">
              Assign Manager
            </div>
            <q-select
              v-model="jiraSyncForm.managerUserId"
              :options="managerUserOptions"
              dark
              outlined
              dense
              clearable
              emit-value
              map-options
              placeholder="Select Manager to show in their profile"
              class="custom-field"
            />
          </div>
        </div>

        <div class="row justify-end q-gutter-x-sm q-mt-lg">
          <q-btn flat dark label="Cancel" to="/projects" no-caps />
          <q-btn
            label="Sync Project from Jira"
            icon="cloud_sync"
            type="submit"
            color="primary"
            class="rounded-btn text-weight-bold"
            unelevated
            :loading="syncingJira"
          />
        </div>
      </q-form>

      <q-form v-else @submit.prevent="handleSubmit" class="q-gutter-y-md">
        <div class="row q-col-gutter-md">
          <!-- Project Name -->
          <div class="col-12 col-md-8">
            <div class="text-caption text-weight-medium text-grey-3 q-mb-xs">
              Project Name <span class="text-negative">*</span>
            </div>
            <q-input
              v-model="form.name"
              dark
              outlined
              dense
              placeholder="e.g. NextGen Web App"
              :rules="[val => !!val || 'Project name is required']"
              class="custom-field"
              @update:model-value="generateProjectKey"
            />
          </div>

          <!-- Project Key (Auto-generated like Jira) -->
          <div class="col-12 col-md-4">
            <div class="text-caption text-weight-medium text-grey-3 q-mb-xs">
              Key <span class="text-negative">*</span>
              <q-icon
                name="help_outline"
                size="14px"
                class="q-ml-xs text-grey-5"
              >
                <q-tooltip
                  >Short uppercase prefix for issue keys (e.g.,
                  NWA-101)</q-tooltip
                >
              </q-icon>
            </div>
            <q-input
              v-model="form.key"
              dark
              outlined
              dense
              placeholder="e.g. NWA"
              :rules="[
                val => !!val || 'Key is required',
                val =>
                  /^[A-Z0-9]{2,10}$/.test(val) ||
                  '2-10 uppercase alphanumeric chars'
              ]"
              class="custom-field"
            />
          </div>
        </div>

        <div class="row q-col-gutter-md">
          <!-- Project Type -->
          <div class="col-12 col-md-6">
            <div class="text-caption text-weight-medium text-grey-3 q-mb-xs">
              Project Type <span class="text-negative">*</span>
            </div>
            <q-select
              v-model="form.type"
              :options="typeOptions"
              dark
              outlined
              dense
              emit-value
              map-options
              :rules="[val => !!val || 'Project type is required']"
              class="custom-field"
            />
          </div>

          <!-- Template -->
          <div class="col-12 col-md-6">
            <div class="text-caption text-weight-medium text-grey-3 q-mb-xs">
              Template <span class="text-negative">*</span>
            </div>
            <q-select
              v-model="form.template"
              :options="templateOptions"
              dark
              outlined
              dense
              emit-value
              map-options
              :rules="[val => !!val || 'Template is required']"
              class="custom-field"
            />
          </div>
        </div>

        <div class="row q-col-gutter-md">
          <!-- Project Lead -->
          <div class="col-12 col-md-6">
            <div class="text-caption text-weight-medium text-grey-3 q-mb-xs">
              Project Lead <span class="text-negative">*</span>
            </div>
            <q-select
              v-model="form.lead"
              :options="userOptions"
              dark
              outlined
              dense
              emit-value
              map-options
              :rules="[val => !!val || 'Project lead is required']"
              class="custom-field"
            >
              <template v-slot:option="scope">
                <q-item v-bind="scope.itemProps">
                  <q-item-section avatar>
                    <q-avatar size="24px" color="primary" text-color="white">
                      {{ scope.opt.label.charAt(0) }}
                    </q-avatar>
                  </q-item-section>
                  <q-item-section>
                    <q-item-label>{{ scope.opt.label }}</q-item-label>
                  </q-item-section>
                </q-item>
              </template>
            </q-select>
          </div>

          <!-- Default Assignee -->
          <div class="col-12 col-md-6">
            <div class="text-caption text-weight-medium text-grey-3 q-mb-xs"
              >Default Assignee</div
            >
            <q-select
              v-model="form.defaultAssignee"
              :options="assigneeOptions"
              dark
              outlined
              dense
              emit-value
              map-options
              class="custom-field"
            />
          </div>
        </div>

        <div v-if="isAdminUser" class="row q-col-gutter-md">
          <div class="col-12 col-md-6">
            <div class="text-caption text-weight-medium text-grey-3 q-mb-xs">
              Assign Manager
            </div>
            <q-select
              v-model="form.manager"
              :options="managerUserOptions"
              dark
              outlined
              dense
              clearable
              emit-value
              map-options
              placeholder="Select Manager to show in their profile"
              class="custom-field"
            />
          </div>
        </div>

        <div class="row q-col-gutter-md">
          <!-- Category -->
          <div class="col-12 col-md-6">
            <div class="text-caption text-weight-medium text-grey-3 q-mb-xs"
              >Project Category</div
            >
            <q-select
              v-model="form.category"
              :options="categoryOptions"
              dark
              outlined
              dense
              emit-value
              map-options
              class="custom-field"
            />
          </div>

          <!-- Access / Security Level -->
          <div class="col-12 col-md-6">
            <div class="text-caption text-weight-medium text-grey-3 q-mb-xs"
              >Access Level</div
            >
            <q-select
              v-model="form.access"
              :options="accessOptions"
              dark
              outlined
              dense
              emit-value
              map-options
              class="custom-field"
            />
          </div>
        </div>
        <div class="row q-col-gutter-md">
          <!-- Category -->
          <div class="col-12 col-md-4">
            <div class="text-caption text-weight-medium text-grey-3 q-mb-xs"
              >Project Stage</div
            >
            <q-select
              v-model="form.stage"
              :options="stages"
              dark
              outlined
              dense
              emit-value
              map-options
              class="custom-field"
            />
          </div>

          <!-- Access / Security Level -->
          <div class="col-12 col-md-4">
            <div class="text-caption text-weight-medium text-grey-3 q-mb-xs"
              >Project Priority</div
            >
            <q-select
              v-model="form.priority"
              :options="priorities"
              dark
              outlined
              dense
              emit-value
              map-options
              class="custom-field"
            />
          </div>
          <div class="col-12 col-md-4">
            <div class="text-caption text-weight-medium text-grey-3 q-mb-xs"
              >Project Permission</div
            >
            <q-select
              v-model="form.permission"
              :options="permissions"
              dark
              outlined
              dense
              emit-value
              map-options
              class="custom-field"
            />
          </div>
        </div>

        <!-- Description -->
        <div>
          <div class="text-caption text-weight-medium text-grey-3 q-mb-xs"
            >Description</div
          >
          <q-input
            v-model="form.description"
            dark
            outlined
            type="textarea"
            rows="4"
            placeholder="Write a brief overview of the project scope, goals, and target release date..."
            class="custom-field"
          />
        </div>

        <!-- Submit Button Group -->
        <div class="row justify-end q-gutter-x-sm q-mt-lg">
          <q-btn flat dark label="Cancel" to="/projects" no-caps />
          <q-btn
            :label="isEditing ? 'Save Changes' : 'Create Project'"
            type="submit"
            color="primary"
            class="rounded-btn text-weight-bold"
            unelevated
            :loading="loading"
          />
        </div>
      </q-form>
    </q-card>

    <!-- Manager Jira Credentials Modal (URL, Email, API Token) -->
    <q-dialog v-model="showJiraConfigModal" persistent>
      <q-card class="bg-slate-800 text-white border-glass rounded-card" style="width: 500px; max-width: 92vw">
        <q-card-section class="row items-center justify-between">
          <div class="text-h6 text-weight-bold">Jira Connection Details</div>
          <q-btn flat round dense icon="close" v-close-popup color="grey-4" />
        </q-card-section>
        <q-card-section class="q-gutter-y-md">
          <div>
            <div class="text-caption text-grey-3 q-mb-xs">1. Jira Site URL *</div>
            <q-input
              v-model="jiraConfigForm.jiraSiteUrl"
              dark
              outlined
              dense
              placeholder="https://your-company.atlassian.net"
              class="custom-field"
            />
          </div>
          <div>
            <div class="text-caption text-grey-3 q-mb-xs">2. Atlassian Email *</div>
            <q-input
              v-model="jiraConfigForm.jiraEmail"
              dark
              outlined
              dense
              type="email"
              placeholder="manager@company.com"
              class="custom-field"
            />
          </div>
          <div>
            <div class="text-caption text-grey-3 q-mb-xs">
              3. Jira API Token
              <span v-if="hasSavedJiraToken" class="text-positive q-ml-xs">(Saved — leave blank to keep)</span>
            </div>
            <q-input
              v-model="jiraConfigForm.jiraApiToken"
              dark
              outlined
              dense
              :type="showJiraToken ? 'text' : 'password'"
              :placeholder="hasSavedJiraToken ? 'Leave blank to keep existing token' : 'Paste Atlassian API token'"
              class="custom-field"
            >
              <template #append>
                <q-icon
                  :name="showJiraToken ? 'visibility_off' : 'visibility'"
                  class="cursor-pointer text-grey-4"
                  @click="showJiraToken = !showJiraToken"
                />
              </template>
            </q-input>
          </div>
        </q-card-section>
        <q-card-actions align="right" class="q-pa-md">
          <q-btn flat label="Cancel" v-close-popup color="grey-4" no-caps />
          <q-btn
            label="Save Jira Details"
            color="primary"
            unelevated
            no-caps
            :loading="savingJiraConfig"
            @click="saveJiraConfig"
          />
        </q-card-actions>
      </q-card>
    </q-dialog>
  </q-page>
</template>

<script setup>
import { computed, reactive, ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Notify } from 'quasar'
import { api } from '@/boot/axios'
import { isAdmin } from '../utils/auth'

const isAdminUser = computed(() => isAdmin())

const router = useRouter()
const route = useRoute()
const loading = ref(false)
const syncingJira = ref(false)
const isEditing = computed(() => Boolean(route.params.id))
const creationMode = ref(route.query.mode === 'jira' ? 'jira' : 'manual')
const hasSavedJiraToken = ref(false)
const showJiraConfigModal = ref(false)
const showJiraToken = ref(false)
const savingJiraConfig = ref(false)

const jiraConfigForm = reactive({
  jiraSiteUrl: '',
  jiraEmail: '',
  jiraApiToken: ''
})

const jiraSyncForm = reactive({
  jiraProjectId: '',
  leadUserId: null,
  managerUserId: null
})

const permissions = ref([])
const stages = ref([])
const priorities = ref([])

const form = reactive({
  name: '',
  key: '',
  type: '',
  template: '',
  lead: '',
  manager: '',
  defaultAssignee: '',
  category: '',
  access: '',
  stage: '',
  priority: '',
  permission: '',
  description: ''
})

// Auto-generate Jira Key from Name
const generateProjectKey = val => {
  if (!val) {
    form.key = ''
    return
  }
  const words = val.trim().split(/\s+/)
  if (words.length === 1) {
    form.key = words[0].substring(0, 3).toUpperCase()
  } else {
    form.key = words
      .map(w => w[0])
      .join('')
      .substring(0, 4)
      .toUpperCase()
  }
}

// Jira Dropdown Options
const typeOptions = ref([])

const templateOptions = ref([])

const categoryOptions = ref([])

const accessOptions = [
  { label: 'Private (Restricted Access)', value: true },
  { label: 'Open (Any Team Member)', value: false }
]

const assigneeOptions = [
  { label: 'Project Lead', value: 'project_lead' },
  { label: 'Unassigned', value: 'unassigned' }
]

const userOptions = ref([])
const managerUserOptions = ref([])

const getId = item => item?.Id ?? item?.id ?? item?.ID ?? ''
const getItems = data => {
  const items = Array.isArray(data) ? data : data?.data
  if (!Array.isArray(items)) {
    throw new Error('The server returned an invalid options response')
  }
  return items
}
const toOption = (item, label) => ({
  label: label(item),
  value: getId(item)
})

const projectTypes = async () => {
  try {
    const { data } = await api.get('/users/project-type/find')
    typeOptions.value = getItems(data).map(type =>
      toOption(type, item => item.typeName)
    )
  } catch (error) {
    console.error('Failed to fetch project types:', error)
    throw error
  }
}

const templatesOptions = async () => {
  try {
    const { data } = await api.get('/users/template/find')
    templateOptions.value = getItems(data).map(template =>
      toOption(template, item => item.templateName)
    )
  } catch (error) {
    console.error('Failed to fetch project templates:', error)
    throw error
  }
}

const extractUserRoleNames = user => {
  if (Array.isArray(user?.roles)) {
    return user.roles
      .map(r => (typeof r === 'string' ? r : r?.roleName || r?.name || ''))
      .filter(Boolean)
  }
  const singleRole =
    user?.role?.roleName || user?.role?.name || (typeof user?.role === 'string' ? user.role : '')
  return singleRole ? [singleRole] : []
}

const isLeadUser = user => /LEAD/i.test(extractUserRoleNames(user).join(' '))
const isManagerUser = user => /MANAGER|MANGER|HR/i.test(extractUserRoleNames(user).join(' '))

const formatUserRoleLabel = user => {
  const cleaned = extractUserRoleNames(user)
    .map(r => r.replace(/^ROLE_/, ''))
    .filter(r => r && r !== 'USERS' && r !== 'USER')
  return cleaned.length > 0 ? `${user.username} (${cleaned.join(', ')})` : user.username
}

const leadsOptions = async () => {
  try {
    const { data } = await api.get('/users')
    const allUsers = getItems(data)
    const users = allUsers.slice().sort((a, b) => {
      const aLead = isLeadUser(a) ? 0 : 1
      const bLead = isLeadUser(b) ? 0 : 1
      return aLead - bLead
    })
    userOptions.value = users.map(lead =>
      toOption(lead, item => formatUserRoleLabel(item))
    )
    const managers = allUsers.filter(isManagerUser)
    managerUserOptions.value = (managers.length ? managers : allUsers).map(mgr =>
      toOption(mgr, item => formatUserRoleLabel(item))
    )
  } catch (error) {
    console.error('Failed to fetch project leads:', error)
    throw error
  }
}

const categoriesOptions = async () => {
  try {
    const { data } = await api.get('/users/categories/find')
    categoryOptions.value = getItems(data).map(category =>
      toOption(category, item => item.categoryName)
    )
  } catch (error) {
    console.error('Failed to fetch project categories:', error)
    throw error
  }
}

const fetchOptions = async () => {
  try {
    const [permissionResponse, stageResponse, priorityResponse] =
      await Promise.all([
        api.get('/users/permission/find'),
        api.get('/users/stage/find'),
        api.get('/users/priority/find'),
        projectTypes(),
        templatesOptions(),
        leadsOptions(),
        categoriesOptions()
      ])
    permissions.value = getItems(permissionResponse.data)
      .map(item => toOption(item, value => value.permissions))
      .sort((a, b) => a.label.localeCompare(b.label))
    stages.value = getItems(stageResponse.data)
      .map(item => toOption(item, value => value.stagesName))
      .sort((a, b) => a.label.localeCompare(b.label))
    priorities.value = getItems(priorityResponse.data)
      .map(item => toOption(item, value => value.priority))
      .sort((a, b) => a.label.localeCompare(b.label))
  } catch (error) {
    console.error('Failed to fetch project form options:', error)
    throw error
  }
}

const relationId = value => {
  if (value === null || value === undefined || value === '') return ''
  const numericValue = Number(value)
  return Number.isNaN(numericValue) ? value : numericValue
}

const relation = value => (value === '' ? null : { Id: relationId(value) })
const templateRelation = value =>
  value === '' ? null : { id: relationId(value) }
const nestedId = value => relationId(value?.Id ?? value?.id ?? value)

const loadProject = async () => {
  const { data } = await api.get('/users/projects/find')
  const projects = getItems(data)
  const project = projects.find(
    item => String(getId(item)) === String(route.params.id)
  )

  if (!project) {
    throw new Error('Project not found')
  }

  form.name = project.projectName ?? ''
  form.key = project.projectKey ?? ''
  form.type = nestedId(project.projectTypes)
  form.template = nestedId(project.template)
  form.lead = nestedId(project.leads)
  form.manager = nestedId(project.manager)
  form.defaultAssignee = project.assignee ?? ''
  form.category = nestedId(project.categories)
  const accessLevel = project.accessLevel ?? project.isRestricted
  form.access = accessLevel === true || accessLevel === 'true'
  form.stage = nestedId(project.stages)
  form.priority = nestedId(project.Priority ?? project.priority)
  form.permission = nestedId(project.permission)
  form.description = project.description ?? ''
}

const fetchSavedJiraConfig = async () => {
  try {
    const { data } = await api.get('/users/projects/jira-config')
    if (data?.jiraSiteUrl) jiraConfigForm.jiraSiteUrl = data.jiraSiteUrl
    if (data?.jiraEmail) jiraConfigForm.jiraEmail = data.jiraEmail
    hasSavedJiraToken.value = Boolean(data?.hasApiToken)
  } catch {
    // Ignore when not configured yet
  }
}

const openJiraConfigModal = () => {
  jiraConfigForm.jiraApiToken = ''
  showJiraConfigModal.value = true
}

const saveJiraConfig = async () => {
  if (!jiraConfigForm.jiraSiteUrl?.trim() || !jiraConfigForm.jiraEmail?.trim()) {
    Notify.create({ type: 'warning', message: 'Jira Site URL and Atlassian Email are required' })
    return
  }
  if (!hasSavedJiraToken.value && !jiraConfigForm.jiraApiToken?.trim()) {
    Notify.create({ type: 'warning', message: 'Jira API Token is required' })
    return
  }
  savingJiraConfig.value = true
  try {
    const { data } = await api.put('/users/projects/jira-config', {
      jiraSiteUrl: jiraConfigForm.jiraSiteUrl.trim(),
      jiraEmail: jiraConfigForm.jiraEmail.trim(),
      jiraApiToken: jiraConfigForm.jiraApiToken.trim() || undefined
    })
    jiraConfigForm.jiraSiteUrl = data?.jiraSiteUrl || jiraConfigForm.jiraSiteUrl.trim()
    jiraConfigForm.jiraEmail = data?.jiraEmail || jiraConfigForm.jiraEmail.trim()
    jiraConfigForm.jiraApiToken = ''
    hasSavedJiraToken.value = true
    showJiraConfigModal.value = false
    Notify.create({ type: 'positive', message: data?.message || 'Jira connection details saved' })
  } catch (error) {
    Notify.create({
      type: 'negative',
      message: error.response?.data?.message || 'Failed to save Jira connection details'
    })
  } finally {
    savingJiraConfig.value = false
  }
}

const handleJiraSync = async () => {
  if (!hasSavedJiraToken.value || !jiraConfigForm.jiraSiteUrl?.trim()) {
    Notify.create({
      type: 'warning',
      message: 'Please save your Jira URL, Email, and API Token first'
    })
    openJiraConfigModal()
    return
  }
  if (syncingJira.value) return
  syncingJira.value = true
  try {
    const { data } = await api.post('/users/projects/sync-jira', {
      jiraProjectId: jiraSyncForm.jiraProjectId.trim(),
      leadUserId: jiraSyncForm.leadUserId,
      managerUserId: jiraSyncForm.managerUserId || undefined
    })

    Notify.create({
      type: 'positive',
      message:
        `${data?.message || 'Project synced from Jira'} ` +
        `(${data?.syncedTasksCount ?? 0} issues synced)`,
      position: 'top'
    })
    router.push('/projects')
  } catch (error) {
    Notify.create({
      type: 'negative',
      message:
        error.response?.data?.message ||
        error.response?.data ||
        'Failed to sync project from Jira',
      position: 'top'
    })
  } finally {
    syncingJira.value = false
  }
}

onMounted(async () => {
  loading.value = true
  try {
    await Promise.all([fetchOptions(), fetchSavedJiraConfig()])
    if (isEditing.value) await loadProject()
  } catch (error) {
    console.error('Failed to initialize project form:', error)
    Notify.create({
      type: 'negative',
      message:
        error.response?.data?.message ||
        error.message ||
        'Failed to load project form'
    })
  } finally {
    loading.value = false
  }
})

const handleSubmit = async () => {
  if (loading.value) return
  loading.value = true
  try {
    const payload = {
      projectName: form.name,
      projectKey: form.key,
      projectTypes: relation(form.type),
      template: templateRelation(form.template),
      leads: relation(form.lead),
      manager: isAdminUser.value ? relation(form.manager) : null,
      assignee: form.defaultAssignee,
      accessLevel: form.access,
      categories: relation(form.category),
      permission: relation(form.permission),
      Priority: relation(form.priority),
      stages: relation(form.stage),
      description: form.description
    }

    if (isEditing.value) {
      await api.put(`/users/projects/update/${route.params.id}`, {
        ...payload,
        Id: relationId(route.params.id)
      })
    } else {
      await api.post('/users/projects/create', payload)
    }

    Notify.create({
      type: 'positive',
      message: isEditing.value
        ? `Project "${form.name}" updated successfully`
        : `Project "${form.name}" (${form.key}) created successfully`,
      position: 'top'
    })

    router.push('/projects')
  } catch (error) {
    console.error('Project creation error:', error)
    Notify.create({
      type: 'negative',
      message: error.response?.data?.message || 'Failed to create project',
      position: 'top'
    })
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.bg-slate-900 {
  background-color: #0f172a;
}
.bg-slate-800 {
  background-color: #1e293b;
}

.border-glass {
  border: 1px solid rgba(255, 255, 255, 0.08);
}
.rounded-card {
  border-radius: 12px;
}
.rounded-btn {
  border-radius: 8px;
}

/* Custom Quasar Input Styling Overrides */
.custom-field :deep(.q-field__control) {
  background: #0f172a !important;
  border-radius: 8px !important;
}
.custom-field :deep(.q-field__native),
.custom-field :deep(.q-field__input) {
  color: #ffffff !important;
}
</style>
