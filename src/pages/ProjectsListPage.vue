<template>
  <q-page class="q-pa-md q-pa-md-lg bg-slate-900 text-white min-h-screen">
    <!-- Header -->
    <div class="row items-center justify-between q-mb-lg gap-md">
      <div>
        <h1 class="text-h4 text-weight-bold q-ma-none text-white">Projects</h1>
        <p class="text-caption text-grey-4 q-mb-none"
          >Manage projects, track initial tasks, and assign team members
          directly.</p
        >
      </div>
      <div v-if="canManageProjects" class="row items-center q-gutter-sm">
        <q-btn
          outline
          color="amber"
          icon="vpn_key"
          :label="hasSavedJiraToken ? 'Update Jira Details' : 'Jira Details'"
          class="rounded-btn text-weight-bold"
          no-caps
          @click="openJiraConfigModal()"
        />
        <q-btn
          outline
          color="info"
          icon="cloud_sync"
          label="Sync from Jira"
          class="rounded-btn text-weight-bold"
          no-caps
          @click="openJiraSyncModal()"
        />
        <q-btn
          color="primary"
          icon="add"
          label="Create Project"
          to="/projects/create"
          unelevated
          class="rounded-btn text-weight-bold"
          no-caps
        />
      </div>
    </div>

    <!-- Summary Cards -->
    <div class="row q-col-gutter-md q-mb-lg">
      <div class="col-12 col-sm-6 col-md-3">
        <q-card class="bg-slate-800 text-white border-glass rounded-card">
          <q-card-section class="row items-center justify-between q-py-sm">
            <div>
              <div class="text-caption text-grey-4">Total Projects</div>
              <div class="text-h5 text-weight-bold">{{ projects.length }}</div>
            </div>
            <q-avatar
              size="36px"
              color="blue-10"
              text-color="blue-2"
              icon="folder"
            />
          </q-card-section>
        </q-card>
      </div>
      <div class="col-12 col-sm-6 col-md-3">
        <q-card class="bg-slate-800 text-white border-glass rounded-card">
          <q-card-section class="row items-center justify-between q-py-sm">
            <div>
              <div class="text-caption text-grey-4">In Progress</div>
              <div class="text-h5 text-weight-bold text-warning">
                {{ projects.filter(p => p.status === 'In Progress').length }}
              </div>
            </div>
            <q-avatar
              size="36px"
              color="amber-10"
              text-color="amber-2"
              icon="sync"
            />
          </q-card-section>
        </q-card>
      </div>
      <div class="col-12 col-sm-6 col-md-3">
        <q-card class="bg-slate-800 text-white border-glass rounded-card">
          <q-card-section class="row items-center justify-between q-py-sm">
            <div>
              <div class="text-caption text-grey-4">Completed</div>
              <div class="text-h5 text-weight-bold text-positive">
                {{ projects.filter(p => p.status === 'Completed').length }}
              </div>
            </div>
            <q-avatar
              size="36px"
              color="green-10"
              text-color="green-2"
              icon="check_circle"
            />
          </q-card-section>
        </q-card>
      </div>
      <div class="col-12 col-sm-6 col-md-3">
        <q-card class="bg-slate-800 text-white border-glass rounded-card">
          <q-card-section class="row items-center justify-between q-py-sm">
            <div>
              <div class="text-caption text-grey-4">Total Assigned Tasks</div>
              <div class="text-h5 text-weight-bold text-primary">{{
                totalTaskCount
              }}</div>
            </div>
            <q-avatar
              size="36px"
              color="purple-10"
              text-color="purple-2"
              icon="assignment"
            />
          </q-card-section>
        </q-card>
      </div>
    </div>

    <!-- Main Table Container -->
    <q-card class="bg-slate-800 border-glass rounded-card q-pa-sm">
      <!-- Search & Filters -->
      <div class="row items-center justify-between q-pa-md q-col-gutter-sm">
        <div class="col-12 col-sm-6 col-md-4">
          <q-input
            v-model="filter"
            dark
            outlined
            dense
            placeholder="Search project name, key, or task..."
            class="custom-field"
          >
            <template #prepend>
              <q-icon name="search" color="grey-5" />
            </template>
          </q-input>
        </div>
        <div class="col-12 col-sm-6 col-md-3">
          <q-select
            v-model="selectedCategory"
            :options="categoryFilterOptions"
            dark
            outlined
            dense
            options-dense
            emit-value
            map-options
            class="custom-field full-width"
          />
        </div>
      </div>

      <!-- Data Table -->
      <q-table
        v-model:expanded="expandedRows"
        flat
        dark
        dense
        :rows="filteredProjects"
        :columns="columns"
        row-key="id"
        :loading="loading"
        :grid="$q.screen.lt.md"
        class="bg-transparent text-grey-3 projects-table"
        :pagination="{ rowsPerPage: 10 }"
      >
        <!-- Mobile Card View -->
        <template #item="props">
          <div class="q-pa-xs col-xs-12 col-sm-6">
            <q-card class="bg-slate-900 border-glass rounded-card q-pa-sm">
              <q-card-section
                class="row items-center justify-between no-wrap q-pb-none"
              >
                <div class="row items-center q-gutter-x-sm">
                  <q-avatar
                    size="32px"
                    color="primary"
                    text-color="white"
                    class="text-weight-bold"
                  >
                    <img
                      v-if="props.row.avatarUrl"
                      :src="props.row.avatarUrl"
                      :alt="props.row.name"
                    />
                    <span v-else>{{ props.row.key }}</span>
                  </q-avatar>
                  <div>
                    <div class="row items-center q-gutter-x-xs">
                      <span class="text-weight-bold text-white">{{
                        props.row.name
                      }}</span>
                      <q-badge
                        v-if="props.row.syncedFromJira"
                        color="info"
                        text-color="white"
                        label="Jira"
                      />
                    </div>
                    <div class="text-caption text-grey-5">{{
                      props.row.category
                    }}</div>
                  </div>
                </div>
                <q-chip
                  size="xs"
                  :color="getStatusColor(props.row.status)"
                  text-color="white"
                  dense
                >
                  {{ props.row.status }}
                </q-chip>
              </q-card-section>

              <q-card-section class="q-py-sm">
                <div class="text-caption text-grey-4 q-mb-xs">
                  Manager: <strong>{{ props.row.manager }}</strong> &bull;
                  Lead: <strong>{{ props.row.lead }}</strong>
                </div>
                <div
                  class="text-caption text-grey-4 q-mb-xs row justify-between"
                >
                  <span>Tasks ({{ props.row.tasks.length }})</span>
                  <span>{{ props.row.progress }}%</span>
                </div>
                <q-linear-progress
                  :value="props.row.progress / 100"
                  color="primary"
                  track-color="slate-700"
                  style="height: 6px"
                  class="rounded-borders"
                />
              </q-card-section>

              <q-card-actions align="between">
                <q-btn
                  v-if="canManageTasks"
                  flat
                  dense
                  icon="add"
                  label="Task"
                  color="primary"
                  size="sm"
                  no-caps
                  @click="openAddTaskModal(props.row)"
                />
                <q-btn
                  flat
                  dense
                  icon="visibility"
                  label="Tasks"
                  color="primary"
                  size="sm"
                  no-caps
                  @click="viewProjectTasks(props.row)"
                />
                <q-btn
                  v-if="canManageProjects && (props.row.syncedFromJira || props.row.jiraProjectId)"
                  flat
                  dense
                  icon="sync"
                  label="Re-sync"
                  color="info"
                  size="sm"
                  no-caps
                  :loading="resyncingProjectId === props.row.id"
                  @click="resyncProjectFromJira(props.row)"
                />
                <q-btn
                  v-if="canManageProjects"
                  flat
                  dense
                  icon="edit"
                  label="Edit"
                  color="warning"
                  size="sm"
                  no-caps
                  @click="editProject(props.row.id)"
                />
                <q-btn
                  v-if="canManageProjects"
                  flat
                  dense
                  icon="delete"
                  label="Delete"
                  color="negative"
                  size="sm"
                  no-caps
                  @click="deleteProject(props.row)"
                />
              </q-card-actions>
            </q-card>
          </div>
        </template>

        <!-- Desktop Columns -->
        <template #body-cell-expand="props">
          <q-td :props="props" auto-width>
            <q-btn
              flat
              round
              dense
              size="sm"
              :icon="props.expanded ? 'expand_less' : 'expand_more'"
              color="grey-4"
              @click="props.expanded = !props.expanded"
            />
          </q-td>
        </template>

        <template #body-cell-name="props">
          <q-td :props="props">
            <div class="row items-center q-gutter-x-sm">
              <q-avatar
                size="32px"
                color="primary"
                text-color="white"
                class="text-weight-bold"
              >
                <img
                  v-if="props.row.avatarUrl"
                  :src="props.row.avatarUrl"
                  :alt="props.row.name"
                />
                <span v-else>{{ props.row.key }}</span>
              </q-avatar>
              <div>
                <div class="row items-center q-gutter-x-xs">
                  <span class="text-weight-medium text-white">{{
                    props.row.name
                  }}</span>
                  <q-badge
                    v-if="props.row.syncedFromJira"
                    color="info"
                    text-color="white"
                    label="Jira"
                  >
                    <q-tooltip>
                      Synced from Jira ID: {{ props.row.jiraProjectId || props.row.key }}
                    </q-tooltip>
                  </q-badge>
                </div>
                <div class="text-caption text-grey-5"
                  >{{ props.row.key }} • {{ props.row.template }}</div
                >
              </div>
            </div>
          </q-td>
        </template>

        <template #body-cell-tasks="props">
          <q-td :props="props">
            <div class="row items-center q-gutter-x-xs">
              <q-chip
                size="xs"
                color="slate-700"
                text-color="grey-3"
                class="text-weight-medium"
              >
                {{ props.row.tasks.length }} Tasks
              </q-chip>
              <!-- Team Member Avatars Stack -->
              <div class="row items-center">
                <q-avatar
                  v-for="(task, i) in props.row.tasks.slice(0, 3)"
                  :key="i"
                  size="22px"
                  color="indigo-7"
                  text-color="white"
                  class="overlapping-avatar"
                >
                  <img
                    v-if="task.assigneeAvatar"
                    :src="task.assigneeAvatar"
                    :alt="task.assignee"
                  />
                  <span v-else>{{ task.assignee.charAt(0) }}</span>
                  <q-tooltip
                    >{{ task.title }} (Assigned: {{ task.assignee }})</q-tooltip
                  >
                </q-avatar>
                <span
                  v-if="props.row.tasks.length > 3"
                  class="text-caption text-grey-5 q-ml-xs"
                >
                  +{{ props.row.tasks.length - 3 }}
                </span>
              </div>
            </div>
          </q-td>
        </template>

        <template #body-cell-progress="props">
          <q-td :props="props" style="min-width: 130px">
            <div class="row items-center justify-between text-caption q-mb-xs">
              <span>{{ props.row.progress }}%</span>
            </div>
            <q-linear-progress
              :value="props.row.progress / 100"
              color="primary"
              track-color="slate-700"
              style="height: 6px"
              class="rounded-borders"
            />
          </q-td>
        </template>

        <template #body-cell-status="props">
          <q-td :props="props" class="text-center">
            <q-chip
              size="sm"
              :color="getStatusColor(props.row.status)"
              text-color="white"
              dense
              class="text-weight-medium q-px-sm"
            >
              {{ props.row.status }}
            </q-chip>
          </q-td>
        </template>

        <template #body-cell-actions="props">
          <q-td :props="props" class="text-right">
            <!-- NEW: View Task Icon (filtered to this project) -->
            <q-btn
              flat
              dense
              round
              icon="visibility"
              color="primary"
              @click="viewProjectTasks(props.row)"
            >
              <q-tooltip>View Project Tasks</q-tooltip>
            </q-btn>

            <q-btn
              v-if="canManageTasks"
              flat
              dense
              round
              icon="add_task"
              color="secondary"
              @click="openAddTaskModal(props.row)"
            >
              <q-tooltip>Add Issue</q-tooltip>
            </q-btn>
            <q-btn
              v-if="canManageProjects && (props.row.syncedFromJira || props.row.jiraProjectId)"
              flat
              dense
              round
              icon="sync"
              color="info"
              :loading="resyncingProjectId === props.row.id"
              @click="resyncProjectFromJira(props.row)"
            >
              <q-tooltip>Re-sync from Jira</q-tooltip>
            </q-btn>
            <q-btn
              v-if="canManageProjects"
              flat
              dense
              round
              icon="edit"
              color="warning"
              @click="editProject(props.row.id)"
            />
            <q-btn
              v-if="canManageProjects"
              flat
              dense
              round
              icon="delete"
              color="negative"
              @click="deleteProject(props.row)"
            />

            <q-btn v-if="canManageProjects" flat round dense icon="more_vert" color="grey-4">
              <q-menu auto-close dark class="bg-slate-800 border-glass">
                <q-list style="min-width: 140px">
                  <q-item clickable @click="viewProject(props.row.id)">
                    <q-item-section avatar
                      ><q-icon name="visibility" size="18px"
                    /></q-item-section>
                    <q-item-section>View Project</q-item-section>
                  </q-item>
                  <q-item clickable @click="editProject(props.row.id)">
                    <q-item-section avatar
                      ><q-icon name="edit" size="18px"
                    /></q-item-section>
                    <q-item-section>Edit Details</q-item-section>
                  </q-item>
                  <q-item v-if="isAdminUser" clickable @click="openAssignManagerModal(props.row)">
                    <q-item-section avatar
                      ><q-icon name="supervisor_account" color="info" size="18px"
                    /></q-item-section>
                    <q-item-section>Assign Manager</q-item-section>
                  </q-item>
                  <q-separator dark />
                  <q-item
                    clickable
                    class="text-negative"
                    @click="deleteProject(props.row)"
                  >
                    <q-item-section avatar
                      ><q-icon name="delete" color="negative" size="18px"
                    /></q-item-section>
                    <q-item-section>Delete</q-item-section>
                  </q-item>
                </q-list>
              </q-menu>
            </q-btn>
          </q-td>
        </template>

        <!-- Expandable Sub-Table Row for Detailed Tasks -->
        <template #row-expansion="props">
          <q-td colspan="100%" class="bg-slate-900 q-pa-md">
            <div class="row items-center justify-between q-mb-sm">
              <div class="text-subtitle2 text-weight-bold text-primary">
                Tasks Breakdown for {{ props.row.name }}
              </div>
              <q-btn
                v-if="canManageTasks"
                size="sm"
                outline
                color="primary"
                icon="add"
                label="Assign New Task"
                no-caps
                class="rounded-btn"
                @click="openAddTaskModal(props.row)"
              />
            </div>

            <div
              v-if="!props.row.tasks || props.row.tasks.length === 0"
              class="text-caption text-grey-5 q-py-xs"
            >
              No tasks created yet for this project.
            </div>

            <div v-else class="row q-col-gutter-xs">
              <div
                v-for="task in props.row.tasks"
                :key="task.id"
                class="col-12 col-sm-6 col-md-4"
              >
                <q-card
                  flat
                  class="bg-slate-800 border-glass q-pa-xs rounded-card cursor-pointer"
                  @click="openTaskDetail(props.row.id, task.id)"
                >
                  <q-card-section class="q-pa-xs">
                    <div class="row items-center justify-between no-wrap">
                      <div class="ellipsis">
                        <span class="text-caption text-primary text-weight-bold q-mr-xs">{{
                          task.key
                        }}</span>
                        <span class="text-weight-medium text-white text-caption">{{
                          task.title
                        }}</span>
                      </div>
                      <q-chip
                        size="xs"
                        :color="task.status === 'Done' ? 'positive' : 'amber-9'"
                        text-color="white"
                        dense
                      >
                        {{ task.status }}
                      </q-chip>
                    </div>
                    <div
                      class="row items-center justify-between q-mt-xs text-caption text-grey-4"
                    >
                      <div class="row items-center q-gutter-x-xs">
                        <q-avatar
                          size="16px"
                          color="indigo"
                          text-color="white"
                        >
                          <img
                            v-if="task.assigneeAvatar"
                            :src="task.assigneeAvatar"
                            :alt="task.assignee"
                          />
                          <span v-else>{{ task.assignee.charAt(0) }}</span>
                        </q-avatar>
                        <span>{{ task.assignee }}</span>
                      </div>
                      <q-btn
                        v-if="canManageTasks"
                        flat
                        round
                        dense
                        icon="delete"
                        size="xs"
                        color="grey-6"
                        @click.stop="removeTask(props.row.id, task.id)"
                      />
                    </div>
                  </q-card-section>
                </q-card>
              </div>
            </div>
          </q-td>
        </template>
      </q-table>
    </q-card>

    <!-- Quick Modal: Add & Assign Task -->
    <!-- Quick Modal: Add & Assign Jira Issue/Task -->
    <q-dialog v-model="showTaskModal" persistent>
      <q-card
        class="bg-slate-800 text-white border-glass rounded-card"
        style="width: 600px; max-width: 90vw"
      >
        <q-card-section class="row items-center justify-between border-b-glass">
          <div class="row items-center q-gutter-x-sm">
            <q-avatar
              size="28px"
              color="primary"
              text-color="white"
              class="text-weight-bold"
            >
              {{ activeProject?.key }}
            </q-avatar>
            <div class="text-h6 text-weight-bold">Create Issue</div>
          </div>
          <q-btn flat round dense icon="close" v-close-popup color="grey-4" />
        </q-card-section>

        <q-card-section
          class="q-pa-md q-gutter-y-md style-scrollbar"
          style="max-height: 75vh; overflow-y: auto"
        >
          <!-- Initial Stage & Priority -->
          <div class="row q-col-gutter-sm">
            <div class="col-12 col-sm-6">
              <div class="text-caption text-grey-4 q-mb-xs">Initial Stage / Status *</div>
              <q-select
                v-model="newTask.stageId"
                :options="stageOptions.length ? stageOptions : issueTypeOptions"
                dark
                outlined
                dense
                emit-value
                map-options
                class="custom-field"
              />
            </div>

            <div class="col-12 col-sm-6">
              <div class="text-caption text-grey-4 q-mb-xs">Priority *</div>
              <q-select
                v-model="newTask.priority"
                :options="priorityOptions"
                dark
                outlined
                dense
                emit-value
                map-options
                class="custom-field"
              />
            </div>
          </div>

          <!-- Summary / Title -->
          <div>
            <div class="text-caption text-grey-4 q-mb-xs"
              >Summary (Task Title) *</div
            >
            <q-input
              v-model="newTask.summary"
              dark
              outlined
              dense
              placeholder="e.g. Implement OAuth2 login flow"
              class="custom-field"
              :rules="[val => !!val || 'Summary is required']"
            />
          </div>

          <!-- Assignee & Reporter -->
          <div class="row q-col-gutter-sm">
            <div class="col-12 col-sm-6">
              <div class="text-caption text-grey-4 q-mb-xs">Assignee *</div>
              <q-select
                v-model="newTask.assignee"
                :options="teamMembers"
                dark
                outlined
                dense
                emit-value
                map-options
                class="custom-field"
              />
            </div>
            <div class="col-12 col-sm-6">
              <div class="text-caption text-grey-4 q-mb-xs">Reporter</div>
              <q-select
                v-model="newTask.reporter"
                :options="teamMembers"
                dark
                outlined
                dense
                emit-value
                map-options
                class="custom-field"
              />
            </div>
          </div>

          <!-- Component & Story Points -->
          <div class="row q-col-gutter-sm">
            <div class="col-12 col-sm-6">
              <div class="text-caption text-grey-4 q-mb-xs">Component</div>
              <q-select
                v-model="newTask.component"
                :options="componentOptions"
                dark
                outlined
                dense
                emit-value
                map-options
                class="custom-field"
              />
            </div>
            <div class="col-12 col-sm-6">
              <div class="text-caption text-grey-4 q-mb-xs">Story Points</div>
              <q-input
                v-model.number="newTask.storyPoints"
                type="number"
                dark
                outlined
                dense
                placeholder="1, 2, 3, 5, 8..."
                class="custom-field"
              />
            </div>
          </div>

          <!-- Due Date & Environment -->
          <div class="row q-col-gutter-sm">
            <div class="col-12 col-sm-6">
              <div class="text-caption text-grey-4 q-mb-xs">Due Date</div>
              <q-input
                v-model="newTask.dueDate"
                dark
                outlined
                dense
                type="date"
                class="custom-field"
              />
            </div>
            <div class="col-12 col-sm-6">
              <div class="text-caption text-grey-4 q-mb-xs">Environment</div>
              <q-select
                v-model="newTask.environment"
                :options="['Development', 'Staging', 'Production']"
                dark
                outlined
                dense
                class="custom-field"
              />
            </div>
          </div>

          <!-- Description -->
          <div>
            <div class="text-caption text-grey-4 q-mb-xs">Description</div>
            <q-input
              v-model="newTask.description"
              dark
              outlined
              type="textarea"
              rows="3"
              placeholder="Detailed acceptance criteria or replication steps..."
              class="custom-field"
            />
          </div>
        </q-card-section>

        <q-card-actions align="right" class="q-pa-md border-t-glass">
          <q-btn flat label="Cancel" v-close-popup color="grey-4" no-caps />
          <q-btn
            label="Create Issue"
            color="primary"
            class="rounded-btn"
            unelevated
            no-caps
            @click="submitTask"
          />
        </q-card-actions>
      </q-card>
    </q-dialog>

    <!-- Modal: Sync Project from Jira -->
    <q-dialog v-model="showJiraSyncModal" persistent>
      <q-card
        class="bg-slate-800 text-white border-glass rounded-card"
        style="width: 560px; max-width: 92vw"
      >
        <q-card-section class="row items-center justify-between border-b-glass">
          <div class="row items-center q-gutter-x-sm">
            <q-icon name="cloud_sync" color="info" size="24px" />
            <div class="text-h6 text-weight-bold">Sync Project from Jira</div>
          </div>
          <q-btn flat round dense icon="close" v-close-popup color="grey-4" />
        </q-card-section>

        <q-card-section class="q-pa-md q-gutter-y-md">
          <div class="row items-center justify-between q-pa-sm rounded-borders bg-slate-900 border-glass">
            <div class="text-caption">
              <div v-if="hasSavedJiraToken && jiraConfigForm.jiraSiteUrl" class="text-positive">
                <q-icon name="check_circle" size="14px" class="q-mr-xs" />
                Connected: <strong>{{ jiraConfigForm.jiraSiteUrl }}</strong> ({{ jiraConfigForm.jiraEmail }})
              </div>
              <div v-else class="text-warning">
                <q-icon name="warning" size="14px" class="q-mr-xs" />
                Add your Jira URL, Email &amp; Token once to sync projects.
              </div>
            </div>
            <q-btn
              flat
              dense
              no-caps
              color="info"
              icon="edit"
              :label="hasSavedJiraToken ? 'Update Jira' : 'Add Jira'"
              @click="openJiraConfigModal()"
            />
          </div>

          <div class="row q-col-gutter-sm">
            <div class="col-12 col-sm-6">
              <div class="text-caption text-grey-4 q-mb-xs">Jira Project ID / Key *</div>
              <q-input
                v-model="jiraSyncForm.jiraProjectId"
                dark
                outlined
                dense
                placeholder="e.g. 10001 or KAN"
                class="custom-field"
              />
            </div>
            <div class="col-12 col-sm-6">
              <div class="text-caption text-grey-4 q-mb-xs">Assign Team Lead *</div>
              <q-select
                v-model="jiraSyncForm.leadUserId"
                :options="leadUserOptions"
                dark
                outlined
                dense
                emit-value
                map-options
                placeholder="Select Team Lead"
                class="custom-field"
              />
            </div>
          </div>
          <div v-if="isAdminUser" class="q-mt-sm">
            <div class="text-caption text-grey-4 q-mb-xs">Assign Manager</div>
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
        </q-card-section>

        <q-card-actions align="right" class="q-pa-md border-t-glass">
          <q-btn flat label="Cancel" v-close-popup color="grey-4" no-caps />
          <q-btn
            label="Sync Now"
            icon="cloud_sync"
            color="info"
            class="rounded-btn"
            unelevated
            no-caps
            :loading="syncingJira"
            @click="submitJiraSync"
          />
        </q-card-actions>
      </q-card>
    </q-dialog>

    <!-- Modal: Manager Jira Credentials (URL, Email, Token) -->
    <q-dialog v-model="showJiraConfigModal" persistent>
      <q-card
        class="bg-slate-800 text-white border-glass rounded-card"
        style="width: 500px; max-width: 92vw"
      >
        <q-card-section class="row items-center justify-between border-b-glass">
          <div class="row items-center q-gutter-x-sm">
            <q-icon name="vpn_key" color="amber" size="22px" />
            <div class="text-h6 text-weight-bold">Jira Connection Details</div>
          </div>
          <q-btn flat round dense icon="close" v-close-popup color="grey-4" />
        </q-card-section>

        <q-card-section class="q-pa-md q-gutter-y-md">
          <div>
            <div class="text-caption text-grey-4 q-mb-xs">1. Jira Site URL *</div>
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
            <div class="text-caption text-grey-4 q-mb-xs">2. Atlassian Email *</div>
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
            <div class="text-caption text-grey-4 q-mb-xs">
              3. Jira API Token
              <span v-if="hasSavedJiraToken" class="text-positive q-ml-xs">
                (Saved — leave blank to keep existing token)
              </span>
            </div>
            <q-input
              v-model="jiraConfigForm.jiraApiToken"
              dark
              outlined
              dense
              :type="showJiraToken ? 'text' : 'password'"
              :placeholder="
                hasSavedJiraToken
                  ? 'Leave blank to keep saved Jira API token'
                  : 'Paste Atlassian API token'
              "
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

        <q-card-actions align="right" class="q-pa-md border-t-glass">
          <q-btn flat label="Cancel" v-close-popup color="grey-4" no-caps />
          <q-btn
            label="Save Jira Details"
            color="primary"
            class="rounded-btn"
            unelevated
            no-caps
            :loading="savingJiraConfig"
            @click="saveJiraConfig"
          />
        </q-card-actions>
      </q-card>
    </q-dialog>

    <!-- Modal: Admin Assign Manager to Project -->
    <q-dialog v-model="showAssignManagerModal" persistent>
      <q-card
        class="bg-slate-800 text-white border-glass rounded-card"
        style="width: 440px; max-width: 92vw"
      >
        <q-card-section class="row items-center justify-between border-b-glass">
          <div class="row items-center q-gutter-x-sm">
            <q-icon name="supervisor_account" color="info" size="22px" />
            <div class="text-h6 text-weight-bold">Assign Manager</div>
          </div>
          <q-btn flat round dense icon="close" v-close-popup color="grey-4" />
        </q-card-section>
        <q-card-section class="q-pa-md q-gutter-y-sm">
          <div class="text-caption text-grey-4">
            Project: <strong class="text-white">{{ assignManagerForm.projectName }}</strong>
          </div>
          <q-select
            v-model="assignManagerForm.managerUserId"
            :options="managerUserOptions"
            dark
            outlined
            dense
            emit-value
            map-options
            label="Select Manager *"
            class="custom-field"
          />
        </q-card-section>
        <q-card-actions align="right" class="q-pa-md border-t-glass">
          <q-btn flat label="Cancel" v-close-popup color="grey-4" no-caps />
          <q-btn
            label="Assign Manager"
            color="info"
            class="rounded-btn"
            unelevated
            no-caps
            :loading="assigningManager"
            @click="submitAssignManager"
          />
        </q-card-actions>
      </q-card>
    </q-dialog>
  </q-page>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { Notify, Dialog } from 'quasar'
import { api } from '@/boot/axios'
import {
  getCurrentUserId,
  hasManagerAccess,
  hasManagementAccess,
  isAdmin
} from '../utils/auth'

const isAdminUser = computed(() => isAdmin())
const canManageProjects = computed(() => hasManagerAccess())
const canManageTasks = computed(() => hasManagementAccess())

const router = useRouter()
const filter = ref('')
const selectedCategory = ref('all')
const expandedRows = ref([])
const showTaskModal = ref(false)
const showJiraSyncModal = ref(false)
const showJiraConfigModal = ref(false)
const showJiraToken = ref(false)
const savingJiraConfig = ref(false)
const syncingJira = ref(false)
const resyncingProjectId = ref(null)
const hasSavedJiraToken = ref(false)
const jiraConfigForm = ref({
  jiraSiteUrl: '',
  jiraEmail: '',
  jiraApiToken: ''
})
const jiraSyncForm = ref({
  jiraProjectId: '',
  leadUserId: null,
  managerUserId: null
})
const showAssignManagerModal = ref(false)
const assigningManager = ref(false)
const assignManagerForm = ref({
  projectId: null,
  projectName: '',
  managerUserId: null
})
const activeProject = ref(null)
const loading = ref(false)

const categoryFilterOptions = computed(() =>
  [
    { label: 'All Categories', value: 'all' },
    ...new Set(projects.value.map(project => project.category))
  ].map(category =>
    typeof category === 'string'
      ? { label: category, value: category }
      : category
  )
)

const teamMembers = ref([])
const leadUserOptions = ref([])
const managerUserOptions = ref([])

const issueTypeOptions = ref([])
const stageOptions = ref([])
const priorityOptions = ref([])

const componentOptions = [
  { label: 'Frontend UI', value: 'Frontend UI' },
  { label: 'Backend API', value: 'Backend API' },
  { label: 'Database', value: 'Database' },
  { label: 'DevOps / Infra', value: 'DevOps / Infra' }
]

const columns = [
  { name: 'expand', label: '', field: 'expand', align: 'center' },
  {
    name: 'name',
    label: 'Project',
    field: 'name',
    align: 'left',
    sortable: true
  },
  {
    name: 'category',
    label: 'Category',
    field: 'category',
    align: 'left',
    sortable: true
  },
  { name: 'manager', label: 'Manager', field: 'manager', align: 'left' },
  { name: 'lead', label: 'Project Lead', field: 'lead', align: 'left' },
  { name: 'tasks', label: 'Assigned Tasks', field: 'tasks', align: 'left' },
  {
    name: 'progress',
    label: 'Completion',
    field: 'progress',
    align: 'left',
    sortable: true
  },
  {
    name: 'status',
    label: 'Status',
    field: 'status',
    align: 'center',
    sortable: true
  },
  { name: 'actions', label: 'Actions', field: 'actions', align: 'right' }
]

// Project list state (initialized empty for API call)
const projects = ref([])

const getEntityId = item => item?.Id ?? item?.id ?? item?.ID ?? null

const isDoneStage = stageName =>
  /done|complete|completed|production|closed|resolved/i.test(String(stageName || ''))

// Fetch and map projects from backend API along with visible tasks
const fetchProjects = async () => {
  loading.value = true
  try {
    const [projectsRes, tasksRes] = await Promise.all([
      api.get('/users/projects/find'),
      api.get('/users/tasks/assign-to').catch(() => ({ data: [] }))
    ])
    const rawData = Array.isArray(projectsRes.data)
      ? projectsRes.data
      : projectsRes.data?.data
    if (!Array.isArray(rawData)) {
      throw new Error('The server returned an invalid project list')
    }

    const rawTasks = Array.isArray(tasksRes.data)
      ? tasksRes.data
      : tasksRes.data?.tasks || tasksRes.data?.data || []

    const tasksByProject = new Map()
    for (const task of rawTasks) {
      const pid = getEntityId(task.projects)
      if (!pid) continue
      const key = String(pid)
      if (!tasksByProject.has(key)) tasksByProject.set(key, [])
      const tId = getEntityId(task)
      tasksByProject.get(key).push({
        ...task,
        id: tId,
        key: task.jiraIssueKey || `${task.projects?.projectKey || 'TASK'}-${tId}`,
        title: task.Summary ?? task.summary ?? task.title ?? 'Untitled task',
        assigneeAvatar: task.assignTo?.avatarUrl || '',
        assignee:
          task.assignTo?.username ||
          `${task.assignTo?.firstName || ''} ${task.assignTo?.lastName || ''}`.trim() ||
          'Unassigned',
        status: task.stages?.stagesName ?? task.status ?? 'To Do'
      })
    }

    projects.value = rawData.map(item => {
      const projectId = getEntityId(item)
      const mappedTasks = tasksByProject.get(String(projectId)) || []
      const doneCount = mappedTasks.filter(t => isDoneStage(t.status)).length
      const computedProgress =
        mappedTasks.length > 0
          ? Math.round((doneCount / mappedTasks.length) * 100)
          : item.progress ?? 0

      return {
        id: projectId,
        key: item.projectKey || 'N/A',
        name: item.projectName || 'Untitled Project',
        avatarUrl: item.avatarUrl || item.leads?.avatarUrl || '',
        jiraProjectId: item.jiraProjectId || '',
        jiraSiteUrl: item.jiraSiteUrl || '',
        syncedFromJira: Boolean(item.syncedFromJira),
        lastSyncedAt: item.lastSyncedAt || null,
        template:
          item.template?.templateName || item.template?.name || 'No template',
        category: item.categories?.categoryName || 'Uncategorized',
        managerId: getEntityId(item.manager),
        manager:
          item.manager?.username ||
          item.createdBy?.username ||
          'Unassigned',
        lead:
          item.leads?.username ||
          (typeof item.assignee === 'string'
            ? item.assignee
            : item.assignee?.username) ||
          'Unassigned',
        progress: computedProgress,
        status:
          item.stages?.stagesName ||
          item.stages?.name ||
          (typeof item.status === 'string' ? item.status : null) ||
          (item.isCompleted ? 'Completed' : 'Active'),
        tasks: mappedTasks
      }
    })
  } catch (error) {
    console.error('Failed to load projects:', error)
    Notify.create({
      type: 'negative',
      message: 'Failed to fetch project list'
    })
  } finally {
    loading.value = false
  }
}

// Trigger API call when component mounts
onMounted(() => {
  fetchProjects()
})

const fetchStageOptions = async () => {
  try {
    const response = await api.get('/users/stage/get-stages')
    const data = Array.isArray(response.data) ? response.data : []
    stageOptions.value = data.map(s => ({
      label: s.stagesName,
      value: getEntityId(s)
    }))
  } catch (error) {
    console.error('Failed to load workflow stages:', error)
  }
}

const fetchIssueTypes = async () => {
  try {
    const response = await api.get('/users/stage/issue-types')
    const issueTypesData = Array.isArray(response.data) ? response.data : []

    issueTypeOptions.value = issueTypesData.map(type => ({
      label: type.stagesName,
      value: getEntityId(type),
      icon: type.icon || 'check_box',
      color: type.color || 'blue'
    }))
  } catch (error) {
    console.error('Failed to load issue types:', error)
  }
}

const fetchPriorityOptions = async () => {
  try {
    const response = await api.get('/users/priority/find')
    const priorityData = Array.isArray(response.data) ? response.data : []

    priorityOptions.value = priorityData.map(p => ({
      label: p.priority,
      value: getEntityId(p)
    }))
  } catch (error) {
    console.error('Failed to load priority options:', error)
    Notify.create({
      type: 'negative',
      message: 'Failed to fetch priority options'
    })
  }
}

const getRoleList = user => {
  if (Array.isArray(user?.roles)) {
    return user.roles
      .map(r => (typeof r === 'string' ? r : r?.roleName || r?.name || ''))
      .filter(Boolean)
  }
  const singleRole =
    user?.role?.roleName || user?.role?.name || (typeof user?.role === 'string' ? user.role : '')
  return singleRole ? [singleRole] : []
}

const isDeveloperUser = user => {
  const joined = getRoleList(user).join(' ')
  return /DEVELOPER|ENGINEER|SEO|USER/i.test(joined) && !/ADMIN|MANAGER|HR|LEAD/i.test(joined)
}

const fetchAssigneeOptions = async () => {
  try {
    const response = await api.get('/users')
    const assigneeData = Array.isArray(response.data) ? response.data : []

    const sorted = assigneeData.slice().sort((a, b) => {
      const aDev = isDeveloperUser(a) ? 0 : 1
      const bDev = isDeveloperUser(b) ? 0 : 1
      return aDev - bDev
    })

    leadUserOptions.value = assigneeData
      .slice()
      .sort((a, b) => {
        const aLead = /LEAD/i.test(getRoleList(a).join(' ')) ? 0 : 1
        const bLead = /LEAD/i.test(getRoleList(b).join(' ')) ? 0 : 1
        return aLead - bLead
      })
      .map(a => {
        const roles = getRoleList(a)
          .map(r => r.replace(/^ROLE_/, ''))
          .filter(r => r && r !== 'USERS' && r !== 'USER')
        return {
          label: roles.length ? `${a.username} (${roles.join(', ')})` : a.username,
          value: getEntityId(a)
        }
      })

    teamMembers.value = sorted.map(a => {
      const roles = getRoleList(a)
        .map(r => r.replace(/^ROLE_/, ''))
        .filter(r => r && r !== 'USERS' && r !== 'USER')
      return {
        label: roles.length ? `${a.username} (${roles.join(', ')})` : a.username,
        value: getEntityId(a)
      }
    })

    const managers = assigneeData.filter(u =>
      /MANAGER|MANGER|HR/i.test(getRoleList(u).join(' '))
    )
    managerUserOptions.value = (managers.length ? managers : assigneeData).map(u => {
      const roles = getRoleList(u)
        .map(r => r.replace(/^ROLE_/, ''))
        .filter(r => r && r !== 'USERS' && r !== 'USER')
      return {
        label: roles.length ? `${u.username} (${roles.join(', ')})` : u.username,
        value: getEntityId(u)
      }
    })
  } catch (error) {
    console.error('Failed to load assignee options:', error)
    Notify.create({
      type: 'negative',
      message: 'Failed to fetch assignee options'
    })
  }
}

const fetchSavedJiraConfig = async () => {
  if (!canManageProjects.value) return
  try {
    const { data } = await api.get('/users/projects/jira-config')
    if (data?.jiraSiteUrl) {
      jiraConfigForm.value.jiraSiteUrl = data.jiraSiteUrl
    }
    if (data?.jiraEmail) {
      jiraConfigForm.value.jiraEmail = data.jiraEmail
    }
    hasSavedJiraToken.value = Boolean(data?.hasApiToken)
  } catch {
    // Ignore if not configured yet
  }
}

const openJiraConfigModal = () => {
  jiraConfigForm.value.jiraApiToken = ''
  showJiraConfigModal.value = true
  fetchSavedJiraConfig()
}

const saveJiraConfig = async () => {
  if (!jiraConfigForm.value.jiraSiteUrl?.trim() || !jiraConfigForm.value.jiraEmail?.trim()) {
    Notify.create({
      type: 'warning',
      message: 'Jira Site URL and Atlassian Email are required'
    })
    return
  }
  if (!hasSavedJiraToken.value && !jiraConfigForm.value.jiraApiToken?.trim()) {
    Notify.create({
      type: 'warning',
      message: 'Jira API Token is required'
    })
    return
  }

  savingJiraConfig.value = true
  try {
    const { data } = await api.put('/users/projects/jira-config', {
      jiraSiteUrl: jiraConfigForm.value.jiraSiteUrl.trim(),
      jiraEmail: jiraConfigForm.value.jiraEmail.trim(),
      jiraApiToken: jiraConfigForm.value.jiraApiToken.trim() || undefined
    })
    jiraConfigForm.value.jiraSiteUrl = data?.jiraSiteUrl || jiraConfigForm.value.jiraSiteUrl.trim()
    jiraConfigForm.value.jiraEmail = data?.jiraEmail || jiraConfigForm.value.jiraEmail.trim()
    jiraConfigForm.value.jiraApiToken = ''
    hasSavedJiraToken.value = true
    showJiraConfigModal.value = false
    Notify.create({
      type: 'positive',
      message: data?.message || 'Jira connection details saved'
    })
  } catch (error) {
    Notify.create({
      type: 'negative',
      message:
        error.response?.data?.message ||
        error.response?.data ||
        'Failed to save Jira connection details'
    })
  } finally {
    savingJiraConfig.value = false
  }
}

const openJiraSyncModal = (project = null) => {
  jiraSyncForm.value = {
    jiraProjectId: project?.jiraProjectId || project?.key || '',
    leadUserId: leadUserOptions.value[0]?.value ?? null,
    managerUserId: project?.managerId ?? null
  }
  showJiraSyncModal.value = true
  fetchSavedJiraConfig()
}

const openAssignManagerModal = project => {
  assignManagerForm.value = {
    projectId: project.id,
    projectName: project.name,
    managerUserId: project.managerId ?? managerUserOptions.value[0]?.value ?? null
  }
  showAssignManagerModal.value = true
}

const submitAssignManager = async () => {
  if (!assignManagerForm.value.projectId || !assignManagerForm.value.managerUserId) {
    Notify.create({ type: 'warning', message: 'Please select a Manager' })
    return
  }
  assigningManager.value = true
  try {
    await api.patch(`/users/projects/${assignManagerForm.value.projectId}/assign-manager`, {
      managerId: assignManagerForm.value.managerUserId
    })
    Notify.create({ type: 'positive', message: 'Manager assigned to project' })
    showAssignManagerModal.value = false
    await fetchProjects()
  } catch (error) {
    Notify.create({
      type: 'negative',
      message: error.response?.data?.message || 'Failed to assign manager'
    })
  } finally {
    assigningManager.value = false
  }
}

const submitJiraSync = async () => {
  if (!hasSavedJiraToken.value || !jiraConfigForm.value.jiraSiteUrl?.trim()) {
    Notify.create({
      type: 'warning',
      message: 'Please configure your Jira URL, Email, and API Token first'
    })
    openJiraConfigModal()
    return
  }
  if (!jiraSyncForm.value.jiraProjectId?.trim()) {
    Notify.create({
      type: 'warning',
      message: 'Jira Project ID or Key is required'
    })
    return
  }
  if (!jiraSyncForm.value.leadUserId) {
    Notify.create({
      type: 'warning',
      message: 'Please assign a Team Lead for this project'
    })
    return
  }

  syncingJira.value = true
  try {
    const { data } = await api.post('/users/projects/sync-jira', {
      jiraProjectId: jiraSyncForm.value.jiraProjectId.trim(),
      leadUserId: jiraSyncForm.value.leadUserId,
      managerUserId: jiraSyncForm.value.managerUserId || undefined
    })

    Notify.create({
      type: 'positive',
      message:
        `${data?.message || 'Project synced from Jira'} ` +
        `(${data?.syncedTasksCount ?? 0} issues synced)`
    })
    showJiraSyncModal.value = false
    await Promise.all([fetchProjects(), fetchStageOptions(), fetchPriorityOptions()])
    const syncedId = getEntityId(data?.project)
    if (syncedId) {
      expandedRows.value = [syncedId]
    }
  } catch (error) {
    Notify.create({
      type: 'negative',
      message:
        error.response?.data?.message ||
        error.response?.data ||
        'Failed to sync project from Jira'
    })
  } finally {
    syncingJira.value = false
  }
}

const resyncProjectFromJira = async project => {
  resyncingProjectId.value = project.id
  try {
    const { data } = await api.post(`/users/projects/${project.id}/sync-jira`, {})
    Notify.create({
      type: 'positive',
      message:
        `${data?.message || 'Re-synced project from Jira'} ` +
        `(${data?.syncedTasksCount ?? 0} issues synced)`
    })
    await Promise.all([fetchProjects(), fetchStageOptions(), fetchPriorityOptions()])
    const syncedId = getEntityId(data?.project) || project.id
    if (syncedId) {
      expandedRows.value = [syncedId]
    }
  } catch (error) {
    const msg =
      error.response?.data?.message ||
      error.response?.data ||
      'Failed to re-sync from Jira'
    Notify.create({ type: 'warning', message: msg })
    openJiraSyncModal(project)
  } finally {
    resyncingProjectId.value = null
  }
}

onMounted(() => {
  fetchStageOptions()
  fetchIssueTypes()
  fetchPriorityOptions()
  fetchAssigneeOptions()
  fetchSavedJiraConfig()
})

// Reactive Task Form aligned with Jira fields
const newTask = ref()

// Corrected search logic to filter by search query & category
const filteredProjects = computed(() => {
  const query = filter.value.toLowerCase().trim()
  return projects.value.filter(p => {
    const matchesCat =
      selectedCategory.value === 'all' || p.category === selectedCategory.value
    const matchesQuery =
      !query ||
      p.name.toLowerCase().includes(query) ||
      p.key.toLowerCase().includes(query) ||
      p.tasks.some(t =>
        (t.title || t.summary || '').toLowerCase().includes(query)
      )
    return matchesCat && matchesQuery
  })
})

const totalTaskCount = computed(() => {
  return projects.value.reduce(
    (total, p) => total + (p.tasks ? p.tasks.length : 0),
    0
  )
})

const getStatusColor = status => {
  switch (status) {
    case 'Completed':
      return 'positive'
    case 'In Progress':
    case 'Active':
      return 'warning'
    case 'On Hold':
      return 'negative'
    default:
      return 'grey-7'
  }
}

const openAddTaskModal = project => {
  activeProject.value = project
  const currentId = getCurrentUserId()
  const matchedReporter = teamMembers.value.find(
    m => currentId && String(m.value) === String(currentId)
  )
  newTask.value = {
    stageId:
      stageOptions.value[0]?.value ?? issueTypeOptions.value[0]?.value ?? null,
    summary: '',
    assignee: teamMembers.value[0]?.value ?? null,
    reporter: matchedReporter?.value ?? teamMembers.value[0]?.value ?? null,
    priority: priorityOptions.value[0]?.value ?? null,
    component: 'Frontend UI',
    storyPoints: 3,
    dueDate: '',
    environment: 'Development',
    description: ''
  }

  showTaskModal.value = true
}

const submitTask = async () => {
  if (!newTask.value.summary?.trim()) {
    Notify.create({ type: 'warning', message: 'Summary is required' })
    return
  }

  try {
    const payload = {
      projects: { Id: Number(activeProject.value.id), id: Number(activeProject.value.id) },
      stages: newTask.value.stageId
        ? { Id: Number(newTask.value.stageId), id: Number(newTask.value.stageId) }
        : null,
      Summary: newTask.value.summary.trim(),
      assignTo: newTask.value.assignee
        ? { Id: Number(newTask.value.assignee), id: Number(newTask.value.assignee) }
        : null,
      priority: newTask.value.priority
        ? { Id: Number(newTask.value.priority), id: Number(newTask.value.priority) }
        : null,
      components: newTask.value.component,
      storyPoint: Number(newTask.value.storyPoints) || 0,
      dueDate: newTask.value.dueDate || null,
      environment: newTask.value.environment,
      description: newTask.value.description,
      permissions: { Id: 1, id: 1 }
    }

    const { data: created } = await api.post('/users/tasks/create', payload)
    const createdId = getEntityId(created)
    const issueKey = `${activeProject.value.key}-${createdId || activeProject.value.tasks.length + 1}`

    Notify.create({
      type: 'positive',
      message: `Issue ${issueKey} created and assigned successfully`
    })
    showTaskModal.value = false
    await fetchProjects()
  } catch (error) {
    Notify.create({
      type: 'negative',
      message:
        error.response?.data?.message ||
        error.response?.data ||
        'Failed to create task'
    })
  }
}

const removeTask = async (projectId, taskId) => {
  try {
    await api.delete(`/users/tasks/delete/${taskId}`)
    const project = projects.value.find(p => p.id === projectId)
    if (project) {
      project.tasks = project.tasks.filter(t => t.id !== taskId)
    }
    Notify.create({ type: 'info', message: 'Task removed' })
  } catch (error) {
    Notify.create({
      type: 'negative',
      message: error.response?.data?.message || 'Failed to remove task'
    })
  }
}

const viewProjectTasks = project => {
  router.push({
    path: '/view/tasks',
    query: { projectId: project.id, project: project.name }
  })
}
const openTaskDetail = (projectId, taskId) => {
  router.push(`/project/${projectId}/view/tasks/${taskId}`)
}
const viewProject = id => router.push(`/projects/${id}/edit`)
const editProject = id => router.push(`/projects/${id}/edit`)

const deleteProject = project => {
  Dialog.create({
    dark: true,
    title: 'Confirm Delete',
    message: `Are you sure you want to delete "${project.name}"?`,
    cancel: true,
    persistent: true
  }).onOk(async () => {
    try {
      await api.delete(`/users/projects/delete/${project.id}`)
      projects.value = projects.value.filter(p => p.id !== project.id)
      Notify.create({
        type: 'positive',
        message: 'Project deleted successfully'
      })
    } catch (error) {
      console.error('Failed to delete project:', error)
      Notify.create({
        type: 'negative',
        message: error.response?.data?.message || 'Failed to delete project'
      })
    }
  })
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

.custom-field :deep(.q-field__control) {
  background: #0f172a !important;
  border-radius: 8px !important;
}
.custom-field :deep(.q-field__native),
.custom-field :deep(.q-field__input) {
  color: #ffffff !important;
}

.overlapping-avatar {
  margin-left: -6px;
  border: 2px solid #1e293b;
}
.projects-table :deep(th) {
  font-weight: 600;
  color: #94a3b8;
}
.border-b-glass {
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
}
.border-t-glass {
  border-top: 1px solid rgba(255, 255, 255, 0.08);
}

/* Custom Dark Scrollbar for Modal Body */
.style-scrollbar::-webkit-scrollbar {
  width: 6px;
}
.style-scrollbar::-webkit-scrollbar-track {
  background: #0f172a;
}
.style-scrollbar::-webkit-scrollbar-thumb {
  background: #334155;
  border-radius: 4px;
}
</style>
