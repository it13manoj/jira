<template>
  <div class="q-pa-md bg-grey-1 min-height-screen">
    <div class="max-width-container">
      <!-- TOP NAVIGATION / BACK BUTTON -->
      <div class="row items-center justify-between q-mb-md">
        <q-btn
          outline
          color="primary"
          icon="arrow_back"
          label="Back to Task Board"
          class="bg-white"
          @click="goBackToBoard"
        >
          <q-tooltip>Return to Task Board List</q-tooltip>
        </q-btn>

        <q-btn
          v-if="task.jiraIssueKey"
          outline
          color="info"
          icon="sync"
          label="Sync Comments with Jira"
          class="bg-white"
          :loading="syncingComments"
          @click="syncJiraTaskComments(false)"
        />
      </div>

      <div class="row q-col-gutter-md">
        <!-- LEFT COLUMN: Task Main Details & Comments -->
        <div class="col-12 col-md-8">
          <q-card flat bordered class="q-pa-md shadow-1 bg-white">
            <!-- Task Header & Title -->
            <div class="row items-center justify-between q-mb-sm">
              <div class="row items-center q-gutter-x-xs">
                <q-icon name="check_box" color="primary" size="24px" />
                <span class="text-subtitle1 text-weight-bold text-grey-8">{{
                  task.key
                }}</span>
              </div>
              <q-badge
                :color="getStatusColor(task.status)"
                class="q-pa-xs text-capitalize"
              >
                {{ task.status }}
              </q-badge>
            </div>

            <div class="text-h5 text-weight-bold q-mb-md">{{ task.title }}</div>

            <!-- Description Section -->
            <div class="q-mb-xl">
              <div class="text-subtitle2 text-bold text-grey-8 q-mb-xs">
                Description
              </div>
              <div
                class="text-body2 text-grey-9 bg-grey-2 q-pa-md rounded-borders"
              >
                {{ task.description || 'No description provided.' }}
              </div>
            </div>

            <q-separator class="q-my-md" />

            <!-- Activity / Comment Section -->
            <div class="text-h6 text-bold q-mb-md">Activity & Comments</div>

            <!-- Add New Comment Box (Jira Rich Style) -->
            <q-card flat bordered class="q-mb-lg bg-grey-1">
              <q-card-section class="q-pa-sm">
                <!-- Preview Reply Target -->
                <div v-if="newComment.replyToAuthorName" class="q-mt-xs q-mb-xs">
                  <q-chip
                    removable
                    dense
                    color="indigo-1"
                    text-color="indigo-9"
                    icon="reply"
                    @remove="clearReplyTarget"
                  >
                    Replying to {{ newComment.replyToAuthorName }}
                  </q-chip>
                </div>

                <q-input
                  v-model="newComment.text"
                  type="textarea"
                  autogrow
                  dense
                  borderless
                  placeholder="Add a comment... (Type @ to mention team members)"
                  class="bg-white q-pa-xs rounded-borders"
                />

                <!-- Preview Uploaded Image Attachment -->
                <div
                  v-if="newComment.imagePreview"
                  class="q-mt-sm relative-position inline-block"
                >
                  <img
                    :src="newComment.imagePreview"
                    class="rounded-borders image-preview"
                  />
                  <q-btn
                    round
                    dense
                    color="negative"
                    icon="close"
                    size="xs"
                    class="absolute-top-right q-ma-xs"
                    @click="removeImage"
                  />
                </div>

                <!-- Preview Added Link -->
                <div v-if="newComment.link" class="q-mt-sm">
                  <q-chip
                    removable
                    color="blue-1"
                    text-color="primary"
                    icon="link"
                    @remove="newComment.link = ''"
                  >
                    {{ newComment.link }}
                  </q-chip>
                </div>

                <!-- Mention Bar / Selector -->
                <div
                  v-if="showMentionOptions"
                  class="q-mt-xs bg-white border-grey q-pa-xs rounded-borders shadow-2"
                >
                  <div class="text-caption text-grey-7 q-px-sm">
                    Select member to mention:
                  </div>
                  <q-list dense>
                    <q-item
                      v-for="user in teamMembers"
                      :key="user.value"
                      clickable
                      v-close-popup
                      @click="insertMention(user.label)"
                    >
                      <q-item-section avatar>
                        <q-avatar
                          size="24px"
                          color="primary"
                          text-color="white"
                        >
                          {{ user.label.charAt(0) }}
                        </q-avatar>
                      </q-item-section>
                      <q-item-section>{{ user.label }}</q-item-section>
                    </q-item>
                  </q-list>
                </div>
              </q-card-section>

              <!-- Editor Toolbar Options (Photo, Link, Mention) -->
              <q-card-actions
                class="row items-center justify-between bg-white q-px-sm"
              >
                <div class="row items-center q-gutter-x-xs">
                  <!-- Image Attachment Button -->
                  <q-btn
                    flat
                    round
                    dense
                    icon="attach_file"
                    color="grey-7"
                    @click="triggerFileInput"
                  >
                    <q-tooltip>Attach Image or Document</q-tooltip>
                  </q-btn>
                  <input
                    ref="fileInput"
                    type="file"
                    accept="image/*,.pdf,.doc,.docx,.txt"
                    class="hidden"
                    @change="handleFileUpload"
                  />

                  <!-- Add Hyperlink Button -->
                  <q-btn
                    flat
                    round
                    dense
                    icon="link"
                    color="grey-7"
                    @click="promptAddLink"
                  >
                    <q-tooltip>Add Link</q-tooltip>
                  </q-btn>

                  <!-- Tag / Mention Member -->
                  <q-btn
                    flat
                    round
                    dense
                    icon="alternate_email"
                    color="grey-7"
                    @click="showMentionOptions = !showMentionOptions"
                  >
                    <q-tooltip>Mention Assignee/Reporter</q-tooltip>
                  </q-btn>
                </div>

                <q-btn
                  color="primary"
                  label="Save Comment"
                  unelevated
                  size="sm"
                  @click="addComment"
                />
              </q-card-actions>
            </q-card>

            <!-- Multiple Comments Thread List -->
            <div class="q-gutter-y-md">
              <div
                v-for="comment in task.comments"
                :key="comment.id"
                class="row q-col-gutter-x-sm"
                :class="{ 'q-ml-lg': comment.replyToAuthorName || comment.parentCommentId }"
              >
                <div class="col-auto">
                  <q-avatar color="primary" text-color="white" size="36px">
                    <img
                      v-if="comment.authorAvatar"
                      :src="comment.authorAvatar"
                      :alt="comment.author"
                    />
                    <span v-else>{{ comment.author.charAt(0) }}</span>
                  </q-avatar>
                </div>

                <div class="col">
                  <q-card flat bordered class="bg-white">
                    <q-card-section class="q-pa-sm">
                      <div class="row items-center justify-between q-mb-xs">
                        <div class="row items-center q-gutter-x-xs">
                          <span class="text-weight-bold text-caption text-grey-9">
                            {{ comment.author }}
                          </span>
                          <q-badge
                            v-if="comment.replyToAuthorName"
                            color="indigo-1"
                            text-color="indigo-9"
                            class="text-caption"
                          >
                            <q-icon name="reply" size="12px" class="q-mr-xs" />
                            Reply to {{ comment.replyToAuthorName }}
                          </q-badge>
                        </div>
                        <div class="row items-center q-gutter-x-xs">
                          <span class="text-caption text-grey-6">
                            {{ comment.timestamp }}
                          </span>
                          <q-btn
                            flat
                            dense
                            no-caps
                            size="xs"
                            icon="reply"
                            label="Reply"
                            color="primary"
                            @click="startReply(comment)"
                          />
                        </div>
                      </div>

                      <!-- Comment Body -->
                      <div
                        class="text-body2 text-grey-9 q-mb-xs"
                        style="white-space: pre-line"
                      >
                        {{ comment.text }}
                      </div>

                      <!-- Comment External Link -->
                      <div v-if="comment.link" class="q-my-xs">
                        <a
                          :href="comment.link"
                          target="_blank"
                          class="text-primary text-caption row items-center"
                        >
                          <q-icon
                            name="open_in_new"
                            size="14px"
                            class="q-mr-xs"
                          />
                          {{ comment.link }}
                        </a>
                      </div>

                      <!-- Comment Photo Attachment -->
                      <div v-if="comment.image" class="q-mt-xs">
                        <q-img
                          :src="comment.image"
                          class="comment-image rounded-borders"
                        />
                      </div>
                    </q-card-section>
                  </q-card>
                </div>
              </div>
              <!-- Attachments Gallery -->
              <div v-if="taskAttachments.length > 0">
                <div class="text-caption text-grey-7 q-mb-xs">
                  Attachments ({{ taskAttachments.length }})
                </div>
                <div class="row q-col-gutter-xs">
                  <div
                    v-for="att in taskAttachments"
                    :key="att.id"
                    class="col-6"
                  >
                    <q-img
                      :src="att.imageUrl"
                      class="rounded-borders border-grey"
                      style="height: 80px; object-fit: cover"
                    />
                  </div>
                </div>
              </div>
            </div>
          </q-card>
        </div>

        <!-- RIGHT COLUMN: Task Attributes (Status, Assignee, Reporter, Priority) -->
        <div class="col-12 col-md-4">
          <q-card flat bordered class="q-pa-md shadow-1 bg-white">
            <div class="text-subtitle1 text-bold q-mb-md">Details</div>

            <div class="q-gutter-y-md">
              <!-- Status / Stage Selection (Developer can update on assigned tasks) -->
              <div>
                <div class="text-caption text-grey-7">Status / Stage</div>
                <q-select
                  v-model="selectedStageId"
                  :options="stageOptions"
                  :disable="!canUpdateTaskStatus"
                  emit-value
                  map-options
                  dense
                  outlined
                  options-dense
                  @update:model-value="onStageChange"
                />
              </div>

              <!-- Assignee Selection -->
              <div>
                <div class="text-caption text-grey-7">Assignee</div>
                <q-select
                  v-model="task.assignToId"
                  :options="teamMembers"
                  :disable="!canManageTaskDetails"
                  emit-value
                  map-options
                  dense
                  outlined
                  options-dense
                  @update:model-value="onAssigneeChange"
                >
                  <template #option="scope">
                    <q-item v-bind="scope.itemProps">
                      <q-item-section avatar>
                        <q-avatar
                          size="24px"
                          color="primary"
                          text-color="white"
                        >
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

              <!-- Reporter Selection -->
              <div>
                <div class="text-caption text-grey-7">Reporter</div>
                <q-select
                  v-model="task.reporter"
                  :options="teamMembers"
                  :disable="!canManageTaskDetails"
                  emit-value
                  map-options
                  dense
                  outlined
                  options-dense
                />
              </div>

              <!-- Priority -->
              <div>
                <div class="text-caption text-grey-7">Priority</div>
                <q-select
                  v-model="task.priority"
                  :options="['Highest', 'High', 'Medium', 'Low']"
                  :disable="!canManageTaskDetails"
                  dense
                  outlined
                  options-dense
                />
              </div>
              <!-- Attachments Gallery -->
              <div v-if="taskAttachments.length > 0">
                <div class="text-caption text-grey-7 q-mb-xs">
                  Attachments ({{ taskAttachments.length }})
                </div>
                <div class="row q-col-gutter-xs">
                  <div
                    v-for="att in taskAttachments"
                    :key="att.id"
                    class="col-6"
                  >
                    <q-img
                      :src="att.imageUrl"
                      class="rounded-borders border-grey"
                      style="height: 80px; object-fit: cover"
                    />
                  </div>
                </div>
              </div>
            </div>
          </q-card>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Notify, Dialog } from 'quasar'
import { api } from '@/boot/axios'
import { getCurrentUserId, hasManagementAccess } from '../utils/auth'

const route = useRoute()
const router = useRouter()
const canManageTaskDetails = computed(() => hasManagementAccess())
const canUpdateTaskStatus = computed(() => {
  if (hasManagementAccess()) return true
  const currentUserId = getCurrentUserId()
  return Boolean(
    currentUserId &&
      task.value.assignToId &&
      String(task.value.assignToId) === String(currentUserId)
  )
})

// Get current projectId and taskId from route params (/project/:projectId/view/tasks/:taskId)
const activeProjectId = computed(() => route.params.projectId || route.params.id || '1')
const activeTaskId = computed(() => route.params.taskId || null)

// Navigation Handler to return to the board list
const goBackToBoard = () => {
  if (window.history.length > 1) {
    router.back()
  } else {
    router.push('/view/tasks')
  }
  Notify.create({
    type: 'info',
    message: 'Returned to Task Board'
  })
}

const fileInput = ref(null)
const showMentionOptions = ref(false)

const teamMembers = ref([])
const stageOptions = ref([])
const selectedStageId = ref(null)
const taskAttachments = ref([])
const syncingComments = ref(false)

const task = ref({
  id: null,
  projectId: null,
  assignToId: null,
  jiraIssueKey: '',
  key: 'TASK',
  title: 'Loading task...',
  description: '',
  status: 'Open',
  assignee: '',
  reporter: '',
  priority: 'Medium',
  comments: []
})

const newComment = ref({
  text: '',
  imagePreview: null,
  link: '',
  parentCommentId: null,
  replyToAuthorName: ''
})

const startReply = comment => {
  newComment.value.parentCommentId = comment.id
  newComment.value.replyToAuthorName = comment.author
}

const clearReplyTarget = () => {
  newComment.value.parentCommentId = null
  newComment.value.replyToAuthorName = ''
}

const getStatusColor = status => {
  switch (status) {
    case 'Done':
    case 'Production':
      return 'positive'
    case 'In Progress':
    case 'Dev':
      return 'warning'
    case 'To Do':
    case 'Open':
      return 'blue-grey'
    default:
      return 'grey'
  }
}

const loadTaskDetails = async () => {
  if (!activeTaskId.value) return
  try {
    const { data } = await api.get(`/users/tasks/${activeTaskId.value}`)
    const tId = data.Id ?? data.id ?? activeTaskId.value
    const projKey = data.projects?.projectKey || 'TASK'
    selectedStageId.value = data.stages?.id ?? data.stages?.Id ?? null
    task.value = {
      ...task.value,
      id: tId,
      projectId: data.projects?.Id ?? data.projects?.id ?? activeProjectId.value,
      assignToId: data.assignTo?.id ?? data.assignTo?.Id ?? null,
      jiraIssueKey: data.jiraIssueKey || '',
      key: data.jiraIssueKey || `${projKey}-${tId}`,
      title: data.Summary || data.summary || 'Untitled Task',
      description: data.description || '',
      status: data.stages?.stagesName || 'Open',
      assignee: data.assignTo?.username || data.assignTo?.email || '',
      reporter: data.createdBy?.username || data.createdBy?.email || '',
      priority: data.priority?.priority || 'Medium'
    }
  } catch (error) {
    console.warn('Could not load task details:', error?.message)
  }
}

const loadStages = async () => {
  try {
    const { data } = await api.get('/users/stage/get-stages')
    const list = Array.isArray(data) ? data : []
    stageOptions.value = list.map(s => ({
      label: s.stagesName,
      value: s.id ?? s.Id
    }))
  } catch (error) {
    console.warn('Could not load stages:', error?.message)
  }
}

const loadTaskImages = async () => {
  if (!activeTaskId.value) return
  try {
    const { data } = await api.get(`/users/images/task/${activeTaskId.value}`)
    const list = Array.isArray(data) ? data : []
    taskAttachments.value = list.map(img => ({
      id: img.id ?? img.Id,
      imageUrl: img.imageUrl
    }))
  } catch (error) {
    console.warn('Could not load task attachments:', error?.message)
  }
}

const onStageChange = async newStageId => {
  if (!task.value.id || !newStageId) return
  try {
    const stageObj = stageOptions.value.find(
      s => String(s.value) === String(newStageId)
    )
    await api.patch(`/users/tasks/change-stage/${task.value.id}`, {
      id: newStageId,
      Id: newStageId,
      stagesName: stageObj?.label
    })
    task.value.status = stageObj?.label || task.value.status
    Notify.create({
      type: 'positive',
      message: `Status updated to "${task.value.status}"`
    })
  } catch (error) {
    await loadTaskDetails()
    Notify.create({
      type: 'negative',
      message:
        error.response?.data?.message ||
        error.response?.data ||
        'You do not have permission to update status'
    })
  }
}

const onAssigneeChange = async newUserId => {
  if (!task.value.id || !newUserId) return
  try {
    await api.patch(`/users/tasks/${task.value.id}/assign`, {
      id: newUserId,
      Id: newUserId
    })
    const member = teamMembers.value.find(
      m => String(m.value) === String(newUserId)
    )
    task.value.assignee = member?.label || task.value.assignee
    Notify.create({
      type: 'positive',
      message: `Task assigned to ${task.value.assignee}`
    })
  } catch (error) {
    await loadTaskDetails()
    Notify.create({
      type: 'negative',
      message:
        error.response?.data?.message ||
        error.response?.data ||
        'Failed to reassign task'
    })
  }
}

const loadTaskComments = async () => {
  if (!activeTaskId.value) return
  try {
    const { data } = await api.get(`/users/comments/task/${activeTaskId.value}`)
    const list = Array.isArray(data) ? data : []
    task.value.comments = list
      .slice()
      .reverse()
      .map(c => ({
        id: c.Id ?? c.id,
        author:
          c.authorName ||
          c.createdBy?.firstName ||
          c.createdBy?.username ||
          c.createdBy?.email ||
          'Team Member',
        authorAvatar: c.authorAvatarUrl || c.createdBy?.avatarUrl || '',
        parentCommentId: c.parentCommentId ?? null,
        replyToAuthorName: c.replyToAuthorName || '',
        text: c.statements || '',
        timestamp: c.createdAt ? new Date(c.createdAt).toLocaleString() : '',
        image: null,
        link: ''
      }))
  } catch (error) {
    console.warn('Could not load task comments:', error?.message)
  }
}

const loadTeamMembers = async () => {
  try {
    const { data } = await api.get('/users')
    const list = Array.isArray(data) ? data : []
    teamMembers.value = list.map(u => {
      const rawRoles = Array.isArray(u?.roles)
        ? u.roles.map(r => (typeof r === 'string' ? r : r?.roleName || r?.name || ''))
        : [u?.role?.roleName || u?.role?.name || (typeof u?.role === 'string' ? u.role : '')]
      const roles = rawRoles
        .filter(Boolean)
        .map(r => r.replace(/^ROLE_/, ''))
        .filter(r => r && r !== 'USERS' && r !== 'USER')
      const base = u.firstName || u.username || u.email
      return {
        label: roles.length ? `${base} (${roles.join(', ')})` : base,
        value: u.id ?? u.Id
      }
    })
  } catch {
    teamMembers.value = []
  }
}

const syncJiraTaskComments = async (silent = false) => {
  if (!activeTaskId.value || !task.value.jiraIssueKey) return
  syncingComments.value = true
  try {
    const { data } = await api.post(`/users/tasks/${activeTaskId.value}/sync-jira`)
    await loadTaskComments()
    if (!silent) {
      Notify.create({
        type: 'positive',
        message: data?.message || 'Synced comments with Jira'
      })
    }
  } catch (error) {
    if (!silent) {
      Notify.create({
        type: 'negative',
        message: error.response?.data?.message || 'Failed to sync Jira comments'
      })
    }
  } finally {
    syncingComments.value = false
  }
}

onMounted(async () => {
  loadStages()
  loadTaskImages()
  loadTeamMembers()
  await loadTaskDetails()
  await loadTaskComments()
  if (task.value.jiraIssueKey) {
    syncJiraTaskComments(true)
  }
})

// Media & Attachment Handlers
const triggerFileInput = () => fileInput.value.click()

const handleFileUpload = event => {
  const file = event.target.files[0]
  if (file) {
    const reader = new FileReader()
    reader.onload = e => {
      newComment.value.imagePreview = e.target.result
    }
    reader.readAsDataURL(file)
  }
}

const removeImage = () => {
  newComment.value.imagePreview = null
}

const promptAddLink = () => {
  Dialog.create({
    title: 'Add External Link',
    message: 'Enter URL (e.g., https://github.com or Figma link):',
    prompt: { model: '', type: 'url' },
    cancel: true,
    persistent: true
  }).onOk(data => {
    if (data) newComment.value.link = data
  })
}

const insertMention = userName => {
  newComment.value.text += ` @${userName} `
  showMentionOptions.value = false
}

// Save Comment & Optional Document/Image Attachment
const addComment = async () => {
  if (!newComment.value.text && !newComment.value.imagePreview) {
    Notify.create({ type: 'warning', message: 'Comment or attachment is required' })
    return
  }

  try {
    const taskRef = activeTaskId.value ? { Id: Number(activeTaskId.value) } : null
    const projectRef = task.value.projectId ? { Id: Number(task.value.projectId) } : null

    if (newComment.value.text || newComment.value.link) {
      const statementText = [newComment.value.text, newComment.value.link]
        .filter(Boolean)
        .join('\n')
      await api.post('/users/comments/create', {
        statements: statementText,
        tasks: taskRef,
        projects: projectRef,
        parentCommentId: newComment.value.parentCommentId || null,
        replyToAuthorName: newComment.value.replyToAuthorName || null,
        status: true
      })
    }

    if (newComment.value.imagePreview) {
      await api.post('/users/images/create', {
        imageUrl: newComment.value.imagePreview,
        tasks: taskRef,
        projects: projectRef,
        status: true
      })
    }

    const hasImage = Boolean(newComment.value.imagePreview)
    newComment.value = {
      text: '',
      imagePreview: null,
      link: '',
      parentCommentId: null,
      replyToAuthorName: ''
    }
    await Promise.all([
      loadTaskComments(),
      hasImage ? loadTaskImages() : Promise.resolve()
    ])
    Notify.create({ type: 'positive', message: 'Saved successfully' })
  } catch (error) {
    Notify.create({
      type: 'negative',
      message:
        error.response?.data?.message ||
        error.response?.data ||
        'Failed to save comment or attachment'
    })
  }
}
</script>

<style scoped>
.max-width-container {
  max-width: 1200px;
  margin: 0 auto;
}
.image-preview {
  max-height: 120px;
  object-fit: cover;
}
.comment-image {
  max-width: 300px;
  max-height: 200px;
  border-radius: 6px;
}
.border-grey {
  border: 1px solid #e0e0e0;
}
.min-height-screen {
  min-height: 100vh;
}
</style>
