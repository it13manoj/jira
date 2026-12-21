<template>
  <q-page class="q-pa-md q-pa-lg-lg bg-slate-900 text-white min-h-screen">
    <!-- Page Header -->
    <div class="row items-center justify-between q-mb-md q-gutter-sm">
      <div>
        <h1 class="text-h5 text-h4-md text-weight-bold q-ma-none text-white">
          Project Workspace Chat
        </h1>
        <p class="text-caption text-grey-4 q-mb-none">
          1-to-1 messaging, project &amp; team group chat, group video calls, and live screen sharing.
        </p>
      </div>
      <div class="row items-center q-gutter-sm">
        <q-chip
          dense
          :color="wsConnected ? 'positive' : 'warning'"
          text-color="white"
          :icon="wsConnected ? 'wifi' : 'wifi_off'"
        >
          {{ wsConnected ? 'Live Connected' : 'Reconnecting...' }}
        </q-chip>
        <q-btn
          outline
          dense
          no-caps
          color="indigo-3"
          icon="person_add"
          label="1-to-1 Chat"
          class="rounded-btn q-px-sm"
          @click="openDirectModal"
        />
        <q-btn
          unelevated
          dense
          no-caps
          color="indigo"
          icon="group_add"
          label="New Group"
          class="rounded-btn q-px-sm"
          @click="openGroupModal"
        />
      </div>
    </div>

    <!-- Incoming Call Banner -->
    <q-banner
      v-if="incomingCall && (!inCall || String(activeCallRoomId) !== String(incomingCall.roomId))"
      class="bg-indigo-9 text-white rounded-card q-mb-md border-glass"
    >
      <template #avatar>
        <q-avatar color="positive" text-color="white" icon="videocam" />
      </template>
      <div class="text-weight-bold">
        Incoming {{ incomingCall.callMode === 'audio' ? 'Audio' : 'Video' }} Call in
        "{{ incomingCall.roomName }}"
      </div>
      <div class="text-caption text-indigo-2">
        Started by {{ incomingCall.startedByName }} &bull;
        {{ incomingCall.participantCount || 1 }} participant(s) in call
      </div>
      <template #action>
        <q-btn
          flat
          no-caps
          color="grey-3"
          label="Decline"
          @click="declineIncomingCall"
        />
        <q-btn
          unelevated
          no-caps
          color="positive"
          icon="call"
          label="Join Call"
          @click="acceptIncomingCall"
        />
      </template>
    </q-banner>

    <!-- Main Chat Workspace Layout -->
    <div class="row q-col-gutter-md style-chat-container">
      <!-- Left Sidebar: Project Channels, Custom Groups & 1-to-1 Direct Chats -->
      <div class="col-12 col-md-4 col-lg-3">
        <q-card class="bg-slate-800 text-white border-glass rounded-card full-height column">
          <q-card-section class="q-pb-sm">
            <q-input
              dark
              dense
              outlined
              v-model="searchQuery"
              placeholder="Search projects, groups, people..."
              input-style="color: #ffffff"
              class="custom-field rounded-borders"
            >
              <template #append>
                <q-icon name="search" size="18px" />
              </template>
            </q-input>
          </q-card-section>

          <q-separator dark />

          <q-card-section class="col col-grow scroll q-pa-none">
            <q-list dark padding dense class="rounded-borders">
              <!-- Project Channels -->
              <q-item-label header class="text-caption text-weight-bold text-indigo-3 q-py-xs">
                PROJECT CHANNELS ({{ projectRooms.length }})
              </q-item-label>
              <q-item
                v-for="room in projectRooms"
                :key="room.id"
                clickable
                v-ripple
                :active="activeRoom?.id === room.id"
                active-class="active-channel"
                @click="selectRoom(room)"
                class="rounded-borders q-mx-sm q-mb-xs"
              >
                <q-item-section avatar class="min-width-auto q-pr-sm">
                  <q-avatar size="30px" color="indigo-9" text-color="white">
                    <img v-if="room.avatarUrl" :src="room.avatarUrl" @error="e => handleImageError(e, room.name)" />
                    <q-icon v-else name="tag" size="16px" />
                  </q-avatar>
                </q-item-section>
                <q-item-section>
                  <q-item-label class="text-weight-medium ellipsis">{{ room.name }}</q-item-label>
                  <q-item-label caption class="text-grey-4 ellipsis">
                    {{ room.lastMessage || 'No messages yet' }}
                  </q-item-label>
                </q-item-section>
                <q-item-section side class="row items-end q-gutter-y-xs">
                  <q-badge v-if="room.activeCall" color="positive" label="LIVE" />
                  <q-badge v-if="unreadCounts[room.id] > 0" color="indigo" rounded :label="unreadCounts[room.id]" />
                </q-item-section>
              </q-item>

              <!-- Custom Groups -->
              <q-item-label header class="text-caption text-weight-bold text-teal-3 q-mt-sm q-py-xs row items-center justify-between">
                <span>TEAM GROUPS ({{ groupRooms.length }})</span>
                <q-btn flat round dense size="xs" icon="add" color="teal-3" @click="openGroupModal" />
              </q-item-label>
              <q-item
                v-for="room in groupRooms"
                :key="room.id"
                clickable
                v-ripple
                :active="activeRoom?.id === room.id"
                active-class="active-channel"
                @click="selectRoom(room)"
                class="rounded-borders q-mx-sm q-mb-xs"
              >
                <q-item-section avatar class="min-width-auto q-pr-sm">
                  <q-avatar size="30px" color="teal-9" text-color="white" icon="groups" />
                </q-item-section>
                <q-item-section>
                  <q-item-label class="text-weight-medium ellipsis">{{ room.name }}</q-item-label>
                  <q-item-label caption class="text-grey-4 ellipsis">
                    {{ room.lastMessage || `${room.members?.length || 0} members` }}
                  </q-item-label>
                </q-item-section>
                <q-item-section side>
                  <q-badge v-if="room.activeCall" color="positive" label="LIVE" />
                  <q-badge v-if="unreadCounts[room.id] > 0" color="indigo" rounded :label="unreadCounts[room.id]" />
                </q-item-section>
              </q-item>

              <!-- Direct 1-to-1 Chats -->
              <q-item-label header class="text-caption text-weight-bold text-amber-3 q-mt-sm q-py-xs row items-center justify-between">
                <span>1-TO-1 DIRECT ({{ directRooms.length }})</span>
                <q-btn flat round dense size="xs" icon="add" color="amber-3" @click="openDirectModal" />
              </q-item-label>
              <q-item
                v-for="room in directRooms"
                :key="room.id"
                clickable
                v-ripple
                :active="activeRoom?.id === room.id"
                active-class="active-channel"
                @click="selectRoom(room)"
                class="rounded-borders q-mx-sm q-mb-xs"
              >
                <q-item-section avatar class="min-width-auto q-pr-sm">
                  <q-avatar size="30px" color="primary" text-color="white">
                    <img v-if="room.avatarUrl" :src="room.avatarUrl" @error="e => handleImageError(e, room.name)" />
                    <span v-else>{{ (room.name || 'U').charAt(0).toUpperCase() }}</span>
                    <q-badge
                      floating
                      rounded
                      :color="isDirectPeerOnline(room) ? 'positive' : 'grey-7'"
                      style="width: 9px; height: 9px; min-height: 9px; padding: 0"
                    />
                  </q-avatar>
                </q-item-section>
                <q-item-section>
                  <q-item-label class="text-weight-medium ellipsis">{{ room.name }}</q-item-label>
                  <q-item-label caption class="text-grey-4 ellipsis">
                    {{ room.lastMessage || 'Direct chat' }}
                  </q-item-label>
                </q-item-section>
                <q-item-section side>
                  <q-badge v-if="room.activeCall" color="positive" label="LIVE" />
                  <q-badge v-if="unreadCounts[room.id] > 0" color="indigo" rounded :label="unreadCounts[room.id]" />
                </q-item-section>
              </q-item>

              <!-- Quick Start DM with Team Peers -->
              <q-item-label v-if="quickPeers.length" header class="text-caption text-weight-bold text-grey-5 q-mt-sm q-py-xs">
                TEAM MEMBERS
              </q-item-label>
              <q-item
                v-for="peer in quickPeers"
                :key="'peer-' + peer.id"
                clickable
                v-ripple
                @click="startDirectChat(peer)"
                class="rounded-borders q-mx-sm q-mb-xs"
              >
                <q-item-section avatar class="min-width-auto q-pr-sm">
                  <q-avatar size="26px" color="slate-700" text-color="white">
                    <img v-if="peer.avatarUrl" :src="peer.avatarUrl" @error="e => handleImageError(e, peer.username)" />
                    <span v-else>{{ (peer.username || 'U').charAt(0).toUpperCase() }}</span>
                    <q-badge
                      floating
                      rounded
                      :color="isUserOnline(peer.id) ? 'positive' : 'grey-7'"
                      style="width: 8px; height: 8px; min-height: 8px; padding: 0"
                    />
                  </q-avatar>
                </q-item-section>
                <q-item-section>
                  <q-item-label class="text-caption text-grey-2 ellipsis">{{ peer.username }}</q-item-label>
                  <q-item-label caption class="text-grey-5" style="font-size: 10px">{{ peer.role }}</q-item-label>
                </q-item-section>
              </q-item>
            </q-list>
          </q-card-section>
        </q-card>
      </div>

      <!-- Right Window: Active Chat & Video Call Stage -->
      <div class="col-12 col-md-8 col-lg-9">
        <q-card class="bg-slate-800 text-white border-glass rounded-card full-height column">
          <!-- Room Header -->
          <q-card-section class="row items-center justify-between border-bottom q-py-sm">
            <div v-if="activeRoom" class="row items-center q-gutter-x-sm">
              <q-avatar size="36px" color="indigo-9" text-color="white">
                <img v-if="activeRoom.avatarUrl" :src="activeRoom.avatarUrl" @error="e => handleImageError(e, activeRoom.name)" />
                <q-icon
                  v-else
                  :name="activeRoom.roomType === 'DIRECT' ? 'person' : activeRoom.roomType === 'CUSTOM_GROUP' ? 'groups' : 'tag'"
                  size="20px"
                />
              </q-avatar>
              <div>
                <div class="row items-center q-gutter-x-xs">
                  <span class="text-subtitle1 text-weight-bold">{{ activeRoom.name }}</span>
                  <q-badge
                    size="sm"
                    :color="activeRoom.roomType === 'DIRECT' ? 'amber-9' : activeRoom.roomType === 'CUSTOM_GROUP' ? 'teal-8' : 'indigo-7'"
                    :label="activeRoom.roomType === 'DIRECT' ? '1-to-1' : activeRoom.roomType === 'CUSTOM_GROUP' ? 'Group' : 'Project'"
                  />
                </div>
                <div class="text-caption text-grey-4">
                  <span v-if="activeTypingNames.length" class="text-indigo-3 text-weight-medium">
                    {{ activeTypingNames.join(', ') }} typing...
                  </span>
                  <span v-else>
                    {{ activeRoom.members?.length || 0 }} member(s) &bull;
                    {{ onlineInActiveRoomCount }} online
                  </span>
                </div>
              </div>
            </div>
            <div v-else class="text-subtitle1 text-grey-4">Select a chat channel or colleague</div>

            <div v-if="activeRoom" class="row items-center q-gutter-x-xs">
              <q-btn
                v-if="!inCall"
                unelevated
                dense
                no-caps
                color="positive"
                icon="videocam"
                :label="activeRoom.activeCall ? `Join Video (${activeRoom.activeCall.participantCount})` : 'Video Call'"
                class="rounded-btn q-px-sm"
                @click="joinOrStartCall('video')"
              />
              <q-btn
                v-if="!inCall"
                outline
                dense
                no-caps
                color="info"
                icon="call"
                :label="activeRoom.activeCall ? 'Join Audio' : 'Audio Call'"
                class="rounded-btn q-px-sm"
                @click="joinOrStartCall('audio')"
              />
              <q-btn
                v-if="inCall"
                unelevated
                dense
                no-caps
                color="negative"
                icon="call_end"
                label="Leave Call"
                class="rounded-btn q-px-sm"
                @click="leaveCall"
              />
              <q-btn
                v-if="activeRoom.roomType !== 'DIRECT'"
                flat
                round
                dense
                icon="group_add"
                color="grey-4"
                @click="openAddMemberModal"
              >
                <q-tooltip>Add Member to Group</q-tooltip>
              </q-btn>
              <q-btn flat round dense icon="people" color="grey-4">
                <q-tooltip>View Members</q-tooltip>
                <q-menu dark class="bg-slate-800 border-glass">
                  <q-list dense style="min-width: 220px">
                    <q-item-label header class="text-caption text-grey-4">Room Members</q-item-label>
                    <q-item v-for="m in activeRoom.members || []" :key="m.id">
                      <q-item-section avatar>
                        <q-avatar size="24px" color="indigo" text-color="white">
                          <img v-if="m.avatarUrl" :src="m.avatarUrl" @error="e => handleImageError(e, m.username)" />
                          <span v-else>{{ (m.username || 'U').charAt(0).toUpperCase() }}</span>
                        </q-avatar>
                      </q-item-section>
                      <q-item-section>
                        <q-item-label>{{ m.username }}</q-item-label>
                        <q-item-label caption class="text-grey-5">{{ m.role }}</q-item-label>
                      </q-item-section>
                      <q-item-section side>
                        <q-badge rounded :color="isUserOnline(m.id) ? 'positive' : 'grey-7'" />
                      </q-item-section>
                    </q-item>
                  </q-list>
                </q-menu>
              </q-btn>
            </div>
          </q-card-section>

          <!-- Active Group/1-to-1 Call Banner (when user isn't in call yet) -->
          <div
            v-if="activeRoom?.activeCall && (!inCall || String(activeCallRoomId) !== String(activeRoom.id))"
            class="q-px-md q-py-xs bg-indigo-10 border-bottom row items-center justify-between"
          >
            <div class="row items-center q-gutter-x-sm text-caption">
              <q-icon name="podcasts" color="positive" size="18px" />
              <span>
                <strong>{{ activeRoom.activeCall.startedByName }}</strong> is in a
                {{ activeRoom.activeCall.callMode === 'audio' ? 'voice' : 'video' }} call
                ({{ activeRoom.activeCall.participantCount }} joined)
              </span>
            </div>
            <q-btn
              unelevated
              dense
              no-caps
              size="sm"
              color="positive"
              icon="videocam"
              label="Join Call Now"
              @click="joinOrStartCall('video')"
            />
          </div>

          <!-- Embedded Video Call + Screen Sharing Stage -->
          <div
            v-if="inCall"
            class="call-stage q-pa-sm border-bottom"
            :class="{ 'call-stage-expanded': callExpanded }"
          >
            <div class="row items-center justify-between q-mb-xs q-px-xs">
              <div class="row items-center q-gutter-x-sm text-caption">
                <q-badge color="positive" label="IN CALL" />
                <span class="text-weight-bold">{{ activeCallRoomName }}</span>
                <span class="text-grey-4">
                  &bull; {{ callTiles.length }} participant(s) &bull; {{ callDurationLabel }}
                </span>
              </div>
              <q-btn
                flat
                dense
                size="sm"
                color="grey-3"
                :icon="callExpanded ? 'close_fullscreen' : 'open_in_full'"
                :label="callExpanded ? 'Show Chat' : 'Expand Call'"
                no-caps
                @click="callExpanded = !callExpanded"
              />
            </div>

            <!-- Spotlight for Active Screen Share -->
            <div v-if="screenShareTile" class="q-mb-sm">
              <div class="video-tile spotlight-tile">
                <video
                  :ref="el => attachStream(el, screenShareTile.stream, screenShareTile.isSelf)"
                  autoplay
                  playsinline
                  :muted="screenShareTile.isSelf"
                  class="video-element contain-video"
                />
                <div class="tile-overlay row items-center justify-between">
                  <span class="text-caption text-weight-bold">
                    <q-icon name="screen_share" color="info" size="14px" class="q-mr-xs" />
                    {{ screenShareTile.username }} (Presenting Screen)
                  </span>
                </div>
              </div>
            </div>

            <!-- Participant Video / Audio Grid -->
            <div class="row q-col-gutter-xs video-grid">
              <div
                v-for="tile in callTiles"
                :key="tile.userId"
                :class="gridColClass"
              >
                <div class="video-tile" :class="{ 'screen-active-border': tile.screenSharing }">
                  <video
                    v-if="hasLiveVideo(tile)"
                    :ref="el => attachStream(el, tile.stream, tile.isSelf)"
                    autoplay
                    playsinline
                    :muted="tile.isSelf"
                    class="video-element"
                    :class="{
                      'mirror-video': tile.isSelf && !tile.screenSharing,
                      'contain-video': tile.screenSharing
                    }"
                  />
                  <div v-else class="video-avatar-fallback column items-center justify-center">
                    <!-- Hidden audio tag so audio-only remote peers still play sound! -->
                    <audio
                      v-if="!tile.isSelf && tile.stream"
                      :ref="el => attachStream(el, tile.stream, false)"
                      autoplay
                      playsinline
                    />
                    <q-avatar size="48px" color="indigo-7" text-color="white">
                      <img v-if="tile.avatarUrl" :src="tile.avatarUrl" @error="e => handleImageError(e, tile.username)" />
                      <span v-else>{{ (tile.username || 'U').charAt(0).toUpperCase() }}</span>
                    </q-avatar>
                    <div class="text-caption text-grey-3 q-mt-xs">{{ tile.username }}</div>
                  </div>

                  <div class="tile-overlay row items-center justify-between">
                    <span class="text-caption ellipsis">
                      {{ tile.isSelf ? 'You' : tile.username }}
                      <q-badge v-if="tile.screenSharing" color="info" label="Screen" class="q-ml-xs" />
                    </span>
                    <div class="row items-center q-gutter-x-xs">
                      <q-icon
                        :name="tile.audioEnabled ? 'mic' : 'mic_off'"
                        :color="tile.audioEnabled ? 'positive' : 'negative'"
                        size="14px"
                      />
                      <q-icon
                        :name="tile.videoEnabled ? 'videocam' : 'videocam_off'"
                        :color="tile.videoEnabled ? 'grey-3' : 'grey-6'"
                        size="14px"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <!-- Call Control Bar -->
            <div class="row items-center justify-center q-gutter-sm q-mt-sm">
              <q-btn
                round
                :color="localAudioEnabled ? 'slate-700' : 'negative'"
                :icon="localAudioEnabled ? 'mic' : 'mic_off'"
                @click="toggleAudio"
              >
                <q-tooltip>{{ localAudioEnabled ? 'Mute Microphone' : 'Unmute Microphone' }}</q-tooltip>
              </q-btn>
              <q-btn
                round
                :color="localVideoEnabled ? 'slate-700' : 'negative'"
                :icon="localVideoEnabled ? 'videocam' : 'videocam_off'"
                @click="toggleVideo"
              >
                <q-tooltip>{{ localVideoEnabled ? 'Turn Camera Off' : 'Turn Camera On' }}</q-tooltip>
              </q-btn>
              <q-btn
                rounded
                no-caps
                :color="isScreenSharing ? 'info' : 'slate-700'"
                :icon="isScreenSharing ? 'stop_screen_share' : 'screen_share'"
                :label="isScreenSharing ? 'Stop Sharing' : 'Share Screen'"
                @click="toggleScreenShare"
              />
              <q-btn
                round
                color="negative"
                icon="call_end"
                @click="leaveCall"
              >
                <q-tooltip>End / Leave Call</q-tooltip>
              </q-btn>
            </div>
          </div>

          <!-- Chat Message Thread Area -->
          <q-card-section
            v-show="!inCall || !callExpanded"
            ref="chatScrollArea"
            class="col col-grow scroll q-pa-md bg-slate-900-50"
          >
            <div v-if="loadingMessages" class="row justify-center q-py-lg">
              <q-spinner color="indigo-4" size="32px" />
            </div>

            <div
              v-else-if="activeMessages.length === 0"
              class="column items-center justify-center text-grey-5 q-py-xl"
            >
              <q-icon name="forum" size="48px" class="q-mb-sm" />
              <div class="text-subtitle2">No messages in this room yet</div>
              <div class="text-caption">Start chatting or start a video call with screen sharing!</div>
            </div>

            <div v-for="msg in activeMessages" :key="msg.id" class="q-mb-md">
              <div v-if="msg.messageType === 'CALL_LOG'" class="row justify-center">
                <q-chip dense color="slate-800" text-color="grey-4" icon="call" size="sm">
                  {{ msg.senderName }} &bull; {{ msg.content }} &bull; {{ formatTime(msg.createdAt) }}
                </q-chip>
              </div>

              <q-chat-message
                v-else
                :name="isSelfMessage(msg) ? 'You' : msg.senderName"
                :stamp="formatTime(msg.createdAt)"
                :sent="isSelfMessage(msg)"
                :bg-color="isSelfMessage(msg) ? 'indigo-9' : 'slate-700'"
                text-color="white"
              >
                <template #avatar>
                  <q-avatar
                    size="36px"
                    color="indigo"
                    text-color="white"
                    class="q-message-avatar"
                    :class="isSelfMessage(msg) ? 'q-ml-sm' : 'q-mr-sm'"
                  >
                    <img
                      v-if="msg.senderAvatar"
                      :src="msg.senderAvatar"
                      @error="e => handleImageError(e, msg.senderName)"
                    />
                    <span v-else>{{ (msg.senderName || 'U').charAt(0).toUpperCase() }}</span>
                  </q-avatar>
                </template>

                <div>
                  <div v-if="msg.content" class="text-body2" style="white-space: pre-wrap">
                    {{ msg.content }}
                  </div>
                  <div v-if="msg.attachmentUrl" class="q-mt-xs">
                    <img
                      v-if="isImageAttachment(msg)"
                      :src="msg.attachmentUrl"
                      :alt="msg.attachmentName || 'Attachment'"
                      class="chat-attachment-img cursor-pointer"
                      @click="previewAttachment(msg)"
                    />
                    <q-btn
                      v-else
                      dense
                      outline
                      no-caps
                      size="sm"
                      color="indigo-2"
                      icon="download"
                      :label="msg.attachmentName || 'Download Attachment'"
                      tag="a"
                      :href="msg.attachmentUrl"
                      :download="msg.attachmentName || 'attachment'"
                    />
                  </div>
                </div>
              </q-chat-message>
            </div>
          </q-card-section>

          <!-- Attachment Preview Bar -->
          <div
            v-if="attachment"
            class="q-px-md q-py-xs bg-slate-900 border-top row items-center justify-between"
          >
            <div class="row items-center q-gutter-x-xs text-caption text-indigo-3">
              <q-icon name="insert_drive_file" size="16px" />
              <span>{{ attachment.name }}</span>
            </div>
            <q-btn flat round dense icon="close" size="xs" color="grey-4" @click="attachment = null" />
          </div>

          <!-- Message Input Bar -->
          <q-card-section v-if="activeRoom" class="q-pa-sm border-top bg-slate-800">
            <q-form @submit.prevent="sendMessage" class="row items-center q-gutter-x-sm">
              <q-input
                dark
                dense
                outlined
                v-model="newMessage"
                placeholder="Type a message..."
                input-style="color: #ffffff"
                class="col custom-field rounded-borders"
                @update:model-value="handleTypingInput"
                @keydown.enter.exact.prevent="sendMessage"
              >
                <template #prepend>
                  <q-btn flat round dense icon="sentiment_satisfied_alt" color="grey-4">
                    <q-menu dark class="bg-slate-800 border-glass q-pa-xs">
                      <div class="row q-gutter-xs" style="max-width: 200px">
                        <q-btn
                          v-for="emoji in quickEmojis"
                          :key="emoji"
                          flat
                          dense
                          size="sm"
                          :label="emoji"
                          @click="newMessage += emoji"
                        />
                      </div>
                    </q-menu>
                  </q-btn>
                </template>
                <template #append>
                  <q-btn flat round dense icon="attach_file" color="grey-4" @click="triggerFileUpload" />
                </template>
              </q-input>

              <q-btn
                type="submit"
                color="indigo"
                icon="send"
                unelevated
                round
                :loading="sendingMessage"
                :disabled="!newMessage.trim() && !attachment"
              />
            </q-form>
          </q-card-section>
        </q-card>
      </div>
    </div>

    <!-- Modal: Start 1-to-1 Direct Chat -->
    <q-dialog v-model="showDirectModal">
      <q-card class="bg-slate-800 text-white border-glass rounded-card" style="width: 420px; max-width: 92vw">
        <q-card-section class="row items-center justify-between border-bottom">
          <div class="text-h6 text-weight-bold">Start 1-to-1 Chat</div>
          <q-btn flat round dense icon="close" v-close-popup color="grey-4" />
        </q-card-section>
        <q-card-section class="q-pa-md">
          <q-select
            v-model="selectedDirectUserId"
            :options="peerOptions"
            dark
            outlined
            dense
            emit-value
            map-options
            label="Select Team Member *"
            class="custom-field"
          />
        </q-card-section>
        <q-card-actions align="right" class="q-pa-md border-top">
          <q-btn flat label="Cancel" v-close-popup color="grey-4" no-caps />
          <q-btn unelevated color="indigo" label="Open Chat" no-caps @click="confirmDirectChat" />
        </q-card-actions>
      </q-card>
    </q-dialog>

    <!-- Modal: Create Custom Group Chat -->
    <q-dialog v-model="showGroupModal">
      <q-card class="bg-slate-800 text-white border-glass rounded-card" style="width: 480px; max-width: 92vw">
        <q-card-section class="row items-center justify-between border-bottom">
          <div class="text-h6 text-weight-bold">Create Team Group Chat</div>
          <q-btn flat round dense icon="close" v-close-popup color="grey-4" />
        </q-card-section>
        <q-card-section class="q-pa-md q-gutter-y-md">
          <q-input
            v-model="groupForm.name"
            dark
            outlined
            dense
            label="Group Name *"
            placeholder="e.g. Sprint 4 Backend Sync"
            input-style="color: #ffffff"
            class="custom-field"
          />
          <q-select
            v-model="groupForm.memberIds"
            :options="peerOptions"
            dark
            outlined
            dense
            multiple
            use-chips
            emit-value
            map-options
            label="Select Group Members *"
            class="custom-field"
          />
        </q-card-section>
        <q-card-actions align="right" class="q-pa-md border-top">
          <q-btn flat label="Cancel" v-close-popup color="grey-4" no-caps />
          <q-btn unelevated color="indigo" label="Create Group" no-caps @click="confirmCreateGroup" />
        </q-card-actions>
      </q-card>
    </q-dialog>

    <!-- Modal: Add Member to Active Group -->
    <q-dialog v-model="showAddMemberModal">
      <q-card class="bg-slate-800 text-white border-glass rounded-card" style="width: 400px; max-width: 92vw">
        <q-card-section class="row items-center justify-between border-bottom">
          <div class="text-h6 text-weight-bold">Add Member to {{ activeRoom?.name }}</div>
          <q-btn flat round dense icon="close" v-close-popup color="grey-4" />
        </q-card-section>
        <q-card-section class="q-pa-md">
          <q-select
            v-model="addMemberUserId"
            :options="peerOptions"
            dark
            outlined
            dense
            emit-value
            map-options
            label="Select Member *"
            class="custom-field"
          />
        </q-card-section>
        <q-card-actions align="right" class="q-pa-md border-top">
          <q-btn flat label="Cancel" v-close-popup color="grey-4" no-caps />
          <q-btn unelevated color="indigo" label="Add Member" no-caps @click="confirmAddMember" />
        </q-card-actions>
      </q-card>
    </q-dialog>

    <!-- Modal: Image Attachment Preview -->
    <q-dialog v-model="showImagePreview">
      <q-card class="bg-slate-900 text-white border-glass" style="max-width: 90vw">
        <q-card-section class="row items-center justify-between">
          <span class="text-subtitle2">{{ previewImageTitle }}</span>
          <q-btn flat round dense icon="close" v-close-popup />
        </q-card-section>
        <q-card-section class="q-pt-none">
          <img :src="previewImageSrc" style="max-width: 82vw; max-height: 75vh; border-radius: 8px" />
        </q-card-section>
      </q-card>
    </q-dialog>

    <!-- Hidden Input for File Attachments -->
    <input type="file" ref="fileInput" class="hidden" @change="handleFileSelected" />
  </q-page>
</template>

<script setup>
import { ref, computed, nextTick, onMounted, onBeforeUnmount } from 'vue'
import { Notify } from 'quasar'
import { api } from '@/boot/axios'
import { getCurrentUserId } from '../utils/auth'

const searchQuery = ref('')
const newMessage = ref('')
const attachment = ref(null)
const fileInput = ref(null)
const chatScrollArea = ref(null)
const loadingMessages = ref(false)
const sendingMessage = ref(false)

const currentUser = ref({
  id: getCurrentUserId() ? Number(getCurrentUserId()) : null,
  username: 'You',
  avatarUrl: ''
})

const rooms = ref([])
const peers = ref([])
const activeRoom = ref(null)
const messagesByRoom = ref({})
const unreadCounts = ref({})
const onlineUserIds = ref(new Set())
const typingByRoom = ref({})

const quickEmojis = ['👍', '✅', '🚀', '🔥', '🎉', '👀', '⚠️', '💯']

// Modals
const showDirectModal = ref(false)
const selectedDirectUserId = ref(null)
const showGroupModal = ref(false)
const groupForm = ref({ name: '', memberIds: [] })
const showAddMemberModal = ref(false)
const addMemberUserId = ref(null)
const showImagePreview = ref(false)
const previewImageSrc = ref('')
const previewImageTitle = ref('')

// WebSocket state
const wsConnected = ref(false)
let ws = null
let reconnectTimer = null
let heartbeatTimer = null
let typingTimeout = null
let isDestroyed = false

// WebRTC Call & Screen Sharing State
const iceServers = ref([
  { urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] }
])
const inCall = ref(false)
const callExpanded = ref(false)
const activeCallRoomId = ref(null)
const activeCallRoomName = ref('')
const incomingCall = ref(null)
const localAudioEnabled = ref(true)
const localVideoEnabled = ref(true)
const isScreenSharing = ref(false)
const localStream = ref(null)
const screenStream = ref(null)
const remoteParticipants = ref({}) // userId -> { userId, username, avatarUrl, audioEnabled, videoEnabled, screenSharing, stream }
const peerConnections = new Map() // userId -> RTCPeerConnection
const pendingIceCandidates = new Map() // userId -> RTCIceCandidateInit[]
const callStartedAt = ref(null)
const callSeconds = ref(0)
let callTimer = null

const getInitialsAvatar = name => {
  const initial = name ? name.charAt(0).toUpperCase() : 'U'
  return `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 40 40"><rect width="40" height="40" fill="%236366f1"/><text x="50%" y="55%" dominant-baseline="middle" text-anchor="middle" fill="white" font-size="18" font-weight="bold">${initial}</text></svg>`
}

const handleImageError = (event, name) => {
  event.target.src = getInitialsAvatar(name)
}

const filteredRooms = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  if (!q) return rooms.value
  return rooms.value.filter(r => (r.name || '').toLowerCase().includes(q))
})

const projectRooms = computed(() => filteredRooms.value.filter(r => r.roomType === 'PROJECT_GROUP'))
const groupRooms = computed(() => filteredRooms.value.filter(r => r.roomType === 'CUSTOM_GROUP'))
const directRooms = computed(() => filteredRooms.value.filter(r => r.roomType === 'DIRECT'))

const quickPeers = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  return peers.value.filter(p => !q || (p.username || '').toLowerCase().includes(q))
})

const peerOptions = computed(() =>
  peers.value.map(p => ({
    label: `${p.username} (${p.role})${isUserOnline(p.id) ? ' • Online' : ''}`,
    value: p.id
  }))
)

const activeMessages = computed(() => {
  if (!activeRoom.value) return []
  return messagesByRoom.value[activeRoom.value.id] || []
})

const isUserOnline = userId => onlineUserIds.value.has(Number(userId))

const isDirectPeerOnline = room => {
  if (!room?.members) return false
  const peer = room.members.find(m => Number(m.id) !== Number(currentUser.value.id))
  return peer ? isUserOnline(peer.id) : false
}

const onlineInActiveRoomCount = computed(() => {
  if (!activeRoom.value?.members) return 0
  return activeRoom.value.members.filter(m => isUserOnline(m.id)).length
})

const activeTypingNames = computed(() => {
  if (!activeRoom.value) return []
  const map = typingByRoom.value[activeRoom.value.id] || {}
  return Object.values(map).filter(Boolean)
})

const callTiles = computed(() => {
  const selfDisplayStream = isScreenSharing.value && screenStream.value
    ? screenStream.value
    : localStream.value
  const tiles = [
    {
      userId: currentUser.value.id || 'self',
      username: currentUser.value.username || 'You',
      avatarUrl: currentUser.value.avatarUrl || '',
      audioEnabled: localAudioEnabled.value,
      videoEnabled: localVideoEnabled.value || isScreenSharing.value,
      screenSharing: isScreenSharing.value,
      stream: selfDisplayStream,
      isSelf: true
    }
  ]
  for (const p of Object.values(remoteParticipants.value)) {
    tiles.push({ ...p, isSelf: false })
  }
  return tiles
})

const screenShareTile = computed(() => callTiles.value.find(t => t.screenSharing && hasLiveVideo(t)) || null)

const gridColClass = computed(() => {
  const count = callTiles.value.length
  if (count <= 1) return 'col-12'
  if (count === 2) return 'col-12 col-sm-6'
  if (count <= 4) return 'col-6 col-md-3'
  return 'col-6 col-sm-4 col-md-3'
})

const callDurationLabel = computed(() => {
  const mins = String(Math.floor(callSeconds.value / 60)).padStart(2, '0')
  const secs = String(callSeconds.value % 60).padStart(2, '0')
  return `${mins}:${secs}`
})

const hasLiveVideo = tile => {
  if (!tile?.stream) return false
  const tracks = tile.stream.getVideoTracks ? tile.stream.getVideoTracks() : []
  return tracks.some(t => t.readyState === 'live' && t.enabled) && (tile.videoEnabled || tile.screenSharing)
}

const attachStream = (el, stream, muted) => {
  if (!el || !stream) return
  if (el.srcObject !== stream) {
    el.srcObject = stream
  }
  el.muted = Boolean(muted)
}

const isSelfMessage = msg => Number(msg.senderId) === Number(currentUser.value.id)

const isImageAttachment = msg =>
  Boolean(msg.attachmentMimeType?.startsWith('image/') || /^data:image\//i.test(msg.attachmentUrl || ''))

const formatTime = iso => {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

const scrollToBottom = () => {
  nextTick(() => {
    if (chatScrollArea.value && chatScrollArea.value.$el) {
      chatScrollArea.value.$el.scrollTop = chatScrollArea.value.$el.scrollHeight
    }
  })
}

const loadInitialData = async () => {
  try {
    const [meRes, roomsRes, peersRes, iceRes] = await Promise.all([
      api.get('/users/me').catch(() => ({ data: null })),
      api.get('/users/chat/rooms'),
      api.get('/users/chat/peers').catch(() => ({ data: [] })),
      api.get('/users/chat/ice-servers').catch(() => ({ data: null }))
    ])

    if (meRes.data) {
      currentUser.value = {
        id: meRes.data.id ?? meRes.data.Id ?? currentUser.value.id,
        username: meRes.data.username || meRes.data.email || 'You',
        avatarUrl: meRes.data.avatarUrl || ''
      }
    }
    if (Array.isArray(iceRes.data?.iceServers) && iceRes.data.iceServers.length) {
      iceServers.value = iceRes.data.iceServers
    }
    peers.value = Array.isArray(peersRes.data) ? peersRes.data : []
    rooms.value = Array.isArray(roomsRes.data) ? roomsRes.data : []

    for (const p of peers.value) {
      if (p.online) onlineUserIds.value.add(Number(p.id))
    }

    if (!activeRoom.value && rooms.value.length > 0) {
      await selectRoom(rooms.value[0])
    } else if (activeRoom.value) {
      const updated = rooms.value.find(r => r.id === activeRoom.value.id)
      if (updated) activeRoom.value = updated
    }
  } catch (error) {
    console.error('Failed to load workspace chat:', error)
    Notify.create({ type: 'negative', message: 'Failed to load workspace chat channels' })
  }
}

const selectRoom = async room => {
  if (!room) return
  activeRoom.value = room
  unreadCounts.value[room.id] = 0
  loadingMessages.value = true
  try {
    const { data } = await api.get(`/users/chat/rooms/${room.id}/messages`)
    messagesByRoom.value = {
      ...messagesByRoom.value,
      [room.id]: Array.isArray(data) ? data : []
    }
    scrollToBottom()
  } catch (error) {
    console.error('Failed to load messages:', error)
    Notify.create({ type: 'negative', message: 'Failed to load chat history' })
  } finally {
    loadingMessages.value = false
  }
}

const appendMessageToRoom = (roomId, msg) => {
  const existingList = messagesByRoom.value[roomId] || []
  if (!existingList.some(m => String(m.id) === String(msg.id))) {
    messagesByRoom.value = {
      ...messagesByRoom.value,
      [roomId]: [...existingList, msg]
    }
  }
  const targetRoom = rooms.value.find(r => String(r.id) === String(roomId))
  if (targetRoom) {
    targetRoom.lastMessage = msg.content || `Attachment: ${msg.attachmentName || 'File'}`
    targetRoom.lastMessageAt = msg.createdAt
  }
  if (activeRoom.value && String(activeRoom.value.id) === String(roomId)) {
    scrollToBottom()
  } else {
    unreadCounts.value[roomId] = (unreadCounts.value[roomId] || 0) + 1
  }
}

const sendMessage = async () => {
  if (!activeRoom.value) return
  const text = newMessage.value.trim()
  const fileObj = attachment.value
  if (!text && !fileObj) return

  const roomId = activeRoom.value.id
  sendingMessage.value = true
  try {
    let attachmentDataUrl = null
    let attachmentName = null
    let attachmentMimeType = null

    if (fileObj) {
      attachmentName = fileObj.name
      attachmentMimeType = fileObj.type || 'application/octet-stream'
      attachmentDataUrl = await readFileAsDataUrl(fileObj)
    }

    // Use WebSocket for lightweight text messages, REST for attachments or fallback
    if (!fileObj && ws && ws.readyState === WebSocket.OPEN) {
      ws.send(
        JSON.stringify({
          type: 'CHAT_MESSAGE',
          roomId,
          content: text,
          messageType: 'TEXT'
        })
      )
    } else {
      const { data } = await api.post(`/users/chat/rooms/${roomId}/messages`, {
        content: text,
        messageType: fileObj ? 'FILE' : 'TEXT',
        attachmentName,
        attachmentUrl: attachmentDataUrl,
        attachmentMimeType
      })
      appendMessageToRoom(roomId, data)
    }

    newMessage.value = ''
    attachment.value = null
    sendTyping(false)
  } catch (error) {
    Notify.create({
      type: 'negative',
      message: error.response?.data?.message || 'Failed to send message'
    })
  } finally {
    sendingMessage.value = false
  }
}

const readFileAsDataUrl = file =>
  new Promise((resolve, reject) => {
    if (file.size > 4 * 1024 * 1024) {
      reject(new Error('Attachment must be 4 MB or smaller'))
      return
    }
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result || ''))
    reader.onerror = () => reject(new Error('Failed to read attachment'))
    reader.readAsDataURL(file)
  })

const triggerFileUpload = () => fileInput.value?.click()

const handleFileSelected = event => {
  const file = event.target.files?.[0]
  if (file) {
    if (file.size > 4 * 1024 * 1024) {
      Notify.create({ type: 'warning', message: 'File size limit is 4 MB' })
    } else {
      attachment.value = file
    }
  }
  event.target.value = ''
}

const previewAttachment = msg => {
  previewImageSrc.value = msg.attachmentUrl
  previewImageTitle.value = msg.attachmentName || 'Image Preview'
  showImagePreview.value = true
}

const handleTypingInput = () => {
  sendTyping(true)
  if (typingTimeout) clearTimeout(typingTimeout)
  typingTimeout = setTimeout(() => sendTyping(false), 1800)
}

const sendTyping = isTyping => {
  if (!activeRoom.value || !ws || ws.readyState !== WebSocket.OPEN) return
  ws.send(JSON.stringify({ type: 'TYPING', roomId: activeRoom.value.id, isTyping }))
}

// 1-to-1 and Custom Group Room Creation
const openDirectModal = () => {
  selectedDirectUserId.value = peers.value[0]?.id ?? null
  showDirectModal.value = true
}

const startDirectChat = async peer => {
  selectedDirectUserId.value = peer.id
  await confirmDirectChat()
}

const confirmDirectChat = async () => {
  if (!selectedDirectUserId.value) return
  try {
    const { data } = await api.post('/users/chat/rooms/direct', {
      targetUserId: selectedDirectUserId.value
    })
    if (!rooms.value.some(r => r.id === data.id)) {
      rooms.value.unshift(data)
    }
    showDirectModal.value = false
    await selectRoom(data)
  } catch (error) {
    Notify.create({
      type: 'negative',
      message: error.response?.data?.message || 'Could not open direct chat'
    })
  }
}

const openGroupModal = () => {
  groupForm.value = { name: '', memberIds: [] }
  showGroupModal.value = true
}

const confirmCreateGroup = async () => {
  if (!groupForm.value.name?.trim()) {
    Notify.create({ type: 'warning', message: 'Group name is required' })
    return
  }
  try {
    const { data } = await api.post('/users/chat/rooms/group', {
      name: groupForm.value.name.trim(),
      memberIds: groupForm.value.memberIds
    })
    rooms.value.unshift(data)
    showGroupModal.value = false
    await selectRoom(data)
    Notify.create({ type: 'positive', message: `Group "${data.name}" created` })
  } catch (error) {
    Notify.create({
      type: 'negative',
      message: error.response?.data?.message || 'Failed to create group'
    })
  }
}

const openAddMemberModal = () => {
  addMemberUserId.value = peers.value[0]?.id ?? null
  showAddMemberModal.value = true
}

const confirmAddMember = async () => {
  if (!activeRoom.value || !addMemberUserId.value) return
  try {
    const { data } = await api.post(`/users/chat/rooms/${activeRoom.value.id}/members`, {
      userId: addMemberUserId.value
    })
    const idx = rooms.value.findIndex(r => r.id === data.id)
    if (idx !== -1) rooms.value[idx] = data
    activeRoom.value = data
    showAddMemberModal.value = false
    Notify.create({ type: 'positive', message: 'Member added to group' })
  } catch (error) {
    Notify.create({
      type: 'negative',
      message: error.response?.data?.message || 'Failed to add member'
    })
  }
}

// ==========================================================
// WebSocket Connection & Real-Time Signaling
// ==========================================================
const getWebSocketUrl = () => {
  const token = localStorage.getItem('token') || ''
  const host = window.location.hostname
  const isLocal = host === 'localhost' || host === '127.0.0.1'
  if (isLocal) {
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
    return `${proto}//${host}:9091/api/v1/ws/workspace?token=${encodeURIComponent(token)}`
  }
  return `wss://173-212-235-87.sslip.io/api/v1/ws/workspace?token=${encodeURIComponent(token)}`
}

const connectWebSocket = () => {
  if (isDestroyed) return
  const token = localStorage.getItem('token')
  if (!token) return

  if (ws && (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING)) {
    return
  }

  try {
    ws = new WebSocket(getWebSocketUrl())
  } catch (err) {
    console.error('WebSocket init failed:', err)
    scheduleReconnect()
    return
  }

  ws.onopen = () => {
    wsConnected.value = true
    if (heartbeatTimer) clearInterval(heartbeatTimer)
    heartbeatTimer = setInterval(() => {
      if (ws && ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ type: 'PING' }))
      }
    }, 25000)
  }

  ws.onmessage = async event => {
    try {
      const data = JSON.parse(event.data)
      await handleWsEvent(data)
    } catch (err) {
      console.error('Failed to handle WS event:', err)
    }
  }

  ws.onclose = () => {
    wsConnected.value = false
    if (heartbeatTimer) clearInterval(heartbeatTimer)
    if (!isDestroyed) scheduleReconnect()
  }

  ws.onerror = () => {
    wsConnected.value = false
  }
}

const scheduleReconnect = () => {
  if (reconnectTimer) clearTimeout(reconnectTimer)
  reconnectTimer = setTimeout(() => connectWebSocket(), 3000)
}

const sendWs = payload => {
  if (ws && ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload))
  }
}

const handleWsEvent = async data => {
  switch (data.type) {
    case 'CONNECTED':
    case 'PRESENCE_UPDATE': {
      onlineUserIds.value = new Set((data.onlineUserIds || []).map(Number))
      break
    }
    case 'CHAT_MESSAGE': {
      if (data.message) {
        appendMessageToRoom(data.roomId, data.message)
      }
      break
    }
    case 'TYPING': {
      if (Number(data.userId) === Number(currentUser.value.id)) break
      const roomTyping = { ...(typingByRoom.value[data.roomId] || {}) }
      if (data.isTyping) {
        roomTyping[data.userId] = data.username || 'Someone'
      } else {
        delete roomTyping[data.userId]
      }
      typingByRoom.value = { ...typingByRoom.value, [data.roomId]: roomTyping }
      break
    }
    case 'CALL_STARTED': {
      updateRoomActiveCall(data.roomId, data.call)
      const targetRoom = rooms.value.find(r => String(r.id) === String(data.roomId))
      if (!inCall.value || String(activeCallRoomId.value) !== String(data.roomId)) {
        incomingCall.value = {
          roomId: data.roomId,
          roomName: targetRoom?.name || 'Workspace Room',
          callMode: data.call?.callMode || 'video',
          startedByName: data.call?.startedByName || 'Teammate',
          participantCount: data.call?.participantCount || 1
        }
      }
      break
    }
    case 'CALL_STATE': {
      updateRoomActiveCall(data.roomId, data.call)
      if (incomingCall.value && String(incomingCall.value.roomId) === String(data.roomId)) {
        incomingCall.value.participantCount = data.call?.participantCount || 1
      }
      break
    }
    case 'CALL_ENDED': {
      updateRoomActiveCall(data.roomId, null)
      if (incomingCall.value && String(incomingCall.value.roomId) === String(data.roomId)) {
        incomingCall.value = null
      }
      if (inCall.value && String(activeCallRoomId.value) === String(data.roomId)) {
        cleanupCallState()
      }
      break
    }
    case 'CALL_REJECTED': {
      Notify.create({
        type: 'info',
        message: `${data.username || 'User'} declined the call`
      })
      break
    }
    case 'CALL_PEERS': {
      updateRoomActiveCall(data.roomId, data.call)
      const peersList = Array.isArray(data.peers) ? data.peers : []
      for (const peer of peersList) {
        registerRemoteParticipant(peer)
        await createAndSendOffer(peer.userId)
      }
      break
    }
    case 'CALL_PARTICIPANT_JOINED': {
      updateRoomActiveCall(data.roomId, data.call)
      if (data.participant) {
        registerRemoteParticipant(data.participant)
      }
      break
    }
    case 'CALL_PARTICIPANT_LEFT': {
      updateRoomActiveCall(data.roomId, data.call)
      removeRemoteParticipant(data.userId)
      break
    }
    case 'CALL_MEDIA_STATE': {
      if (data.participant) {
        const uid = Number(data.participant.userId)
        if (remoteParticipants.value[uid]) {
          remoteParticipants.value = {
            ...remoteParticipants.value,
            [uid]: {
              ...remoteParticipants.value[uid],
              audioEnabled: data.participant.audioEnabled,
              videoEnabled: data.participant.videoEnabled,
              screenSharing: data.participant.screenSharing
            }
          }
        }
      }
      break
    }
    case 'RTC_OFFER': {
      await handleIncomingOffer(data)
      break
    }
    case 'RTC_ANSWER': {
      await handleIncomingAnswer(data)
      break
    }
    case 'RTC_ICE_CANDIDATE': {
      await handleIncomingIceCandidate(data)
      break
    }
  }
}

const updateRoomActiveCall = (roomId, callObj) => {
  const target = rooms.value.find(r => String(r.id) === String(roomId))
  if (target) target.activeCall = callObj || null
  if (activeRoom.value && String(activeRoom.value.id) === String(roomId)) {
    activeRoom.value = { ...activeRoom.value, activeCall: callObj || null }
  }
}

// ==========================================================
// WebRTC Mesh Video Calling & Screen Sharing
// ==========================================================
const acceptIncomingCall = async () => {
  if (!incomingCall.value) return
  const target = rooms.value.find(r => String(r.id) === String(incomingCall.value.roomId))
  const mode = incomingCall.value.callMode || 'video'
  incomingCall.value = null
  if (target) {
    await selectRoom(target)
    await joinOrStartCall(mode, target)
  }
}

const declineIncomingCall = () => {
  if (!incomingCall.value) return
  sendWs({ type: 'CALL_REJECT', roomId: incomingCall.value.roomId })
  incomingCall.value = null
}

const joinOrStartCall = async (mode = 'video', targetRoom = null) => {
  const room = targetRoom || activeRoom.value
  if (!room) return
  if (!ws || ws.readyState !== WebSocket.OPEN) {
    Notify.create({ type: 'warning', message: 'Connecting to live server... please try again in a second' })
    connectWebSocket()
    return
  }
  if (inCall.value && String(activeCallRoomId.value) !== String(room.id)) {
    await leaveCall()
  }

  const wantVideo = mode === 'video'
  try {
    localStream.value = await navigator.mediaDevices.getUserMedia({
      audio: true,
      video: wantVideo
        ? { width: { ideal: 1280 }, height: { ideal: 720 } }
        : false
    })
    localAudioEnabled.value = true
    localVideoEnabled.value = wantVideo
  } catch (err) {
    // Fallback to audio-only if camera permission blocked or unavailable
    try {
      localStream.value = await navigator.mediaDevices.getUserMedia({ audio: true, video: false })
      localAudioEnabled.value = true
      localVideoEnabled.value = false
      Notify.create({ type: 'info', message: 'Joined with microphone only (camera unavailable)' })
    } catch (audioErr) {
      localStream.value = new MediaStream()
      localAudioEnabled.value = false
      localVideoEnabled.value = false
      Notify.create({
        type: 'warning',
        message: 'Joined call without local mic/camera (browser permission denied)'
      })
    }
  }

  inCall.value = true
  activeCallRoomId.value = room.id
  activeCallRoomName.value = room.name
  incomingCall.value = null
  startCallTimer()

  sendWs({
    type: 'CALL_JOIN',
    roomId: room.id,
    callMode: mode,
    audioEnabled: localAudioEnabled.value,
    videoEnabled: localVideoEnabled.value
  })
}

const registerRemoteParticipant = peer => {
  const uid = Number(peer.userId)
  if (!uid || uid === Number(currentUser.value.id)) return
  const existing = remoteParticipants.value[uid]
  remoteParticipants.value = {
    ...remoteParticipants.value,
    [uid]: {
      userId: uid,
      username: peer.username || existing?.username || 'Teammate',
      avatarUrl: peer.avatarUrl || existing?.avatarUrl || '',
      audioEnabled: peer.audioEnabled ?? existing?.audioEnabled ?? true,
      videoEnabled: peer.videoEnabled ?? existing?.videoEnabled ?? true,
      screenSharing: peer.screenSharing ?? existing?.screenSharing ?? false,
      stream: existing?.stream || new MediaStream()
    }
  }
}

const removeRemoteParticipant = userId => {
  const uid = Number(userId)
  const pc = peerConnections.get(uid)
  if (pc) {
    pc.close()
    peerConnections.delete(uid)
  }
  pendingIceCandidates.delete(uid)
  const copy = { ...remoteParticipants.value }
  delete copy[uid]
  remoteParticipants.value = copy
}

const getOrCreatePeerConnection = peerUserId => {
  const uid = Number(peerUserId)
  if (peerConnections.has(uid)) {
    return peerConnections.get(uid)
  }

  const pc = new RTCPeerConnection({ iceServers: iceServers.value })

  // Attach local audio track + active video track (screen share takes priority over camera)
  if (localStream.value) {
    for (const track of localStream.value.getAudioTracks()) {
      pc.addTrack(track, localStream.value)
    }
  }
  const activeVideoTrack = getActiveLocalVideoTrack()
  if (activeVideoTrack) {
    const ownerStream = isScreenSharing.value && screenStream.value ? screenStream.value : localStream.value
    pc.addTrack(activeVideoTrack, ownerStream)
  } else {
    pc.addTransceiver('video', { direction: 'sendrecv' })
  }

  pc.onicecandidate = event => {
    if (event.candidate && activeCallRoomId.value) {
      sendWs({
        type: 'RTC_ICE_CANDIDATE',
        roomId: activeCallRoomId.value,
        targetUserId: uid,
        candidate: event.candidate
      })
    }
  }

  pc.ontrack = event => {
    const existing = remoteParticipants.value[uid] || {
      userId: uid,
      username: 'Teammate',
      avatarUrl: '',
      audioEnabled: true,
      videoEnabled: true,
      screenSharing: false,
      stream: new MediaStream()
    }
    const stream = existing.stream || new MediaStream()
    if (event.streams && event.streams[0]) {
      for (const t of event.streams[0].getTracks()) {
        if (!stream.getTracks().some(et => et.id === t.id)) {
          stream.addTrack(t)
        }
      }
    } else if (event.track && !stream.getTracks().some(et => et.id === event.track.id)) {
      stream.addTrack(event.track)
    }
    remoteParticipants.value = {
      ...remoteParticipants.value,
      [uid]: { ...existing, stream }
    }
  }

  pc.onconnectionstatechange = () => {
    if (pc.connectionState === 'failed') {
      pc.restartIce?.()
    }
  }

  peerConnections.set(uid, pc)
  return pc
}

const createAndSendOffer = async peerUserId => {
  const pc = getOrCreatePeerConnection(peerUserId)
  const offer = await pc.createOffer({ offerToReceiveAudio: true, offerToReceiveVideo: true })
  await pc.setLocalDescription(offer)
  sendWs({
    type: 'RTC_OFFER',
    roomId: activeCallRoomId.value,
    targetUserId: Number(peerUserId),
    sdp: pc.localDescription
  })
}

const handleIncomingOffer = async data => {
  const fromId = Number(data.fromUserId)
  if (!inCall.value || String(data.roomId) !== String(activeCallRoomId.value)) return

  if (!remoteParticipants.value[fromId]) {
    registerRemoteParticipant({
      userId: fromId,
      username: data.fromUsername || 'Teammate'
    })
  }
  const pc = getOrCreatePeerConnection(fromId)
  await pc.setRemoteDescription(new RTCSessionDescription(data.sdp))
  await flushIceCandidates(fromId, pc)

  const answer = await pc.createAnswer()
  await pc.setLocalDescription(answer)
  sendWs({
    type: 'RTC_ANSWER',
    roomId: activeCallRoomId.value,
    targetUserId: fromId,
    sdp: pc.localDescription
  })
}

const handleIncomingAnswer = async data => {
  const fromId = Number(data.fromUserId)
  const pc = peerConnections.get(fromId)
  if (!pc) return
  await pc.setRemoteDescription(new RTCSessionDescription(data.sdp))
  await flushIceCandidates(fromId, pc)
}

const handleIncomingIceCandidate = async data => {
  const fromId = Number(data.fromUserId)
  if (!data.candidate) return
  const pc = peerConnections.get(fromId)
  if (pc && pc.remoteDescription) {
    try {
      await pc.addIceCandidate(new RTCIceCandidate(data.candidate))
    } catch (err) {
      console.debug('ICE candidate add error:', err)
    }
  } else {
    const queue = pendingIceCandidates.get(fromId) || []
    queue.push(data.candidate)
    pendingIceCandidates.set(fromId, queue)
  }
}

const flushIceCandidates = async (peerUserId, pc) => {
  const queue = pendingIceCandidates.get(peerUserId)
  if (!queue?.length) return
  pendingIceCandidates.delete(peerUserId)
  for (const cand of queue) {
    try {
      await pc.addIceCandidate(new RTCIceCandidate(cand))
    } catch (err) {
      console.debug('Queued ICE candidate add error:', err)
    }
  }
}

const getActiveLocalVideoTrack = () => {
  if (isScreenSharing.value && screenStream.value) {
    const sTrack = screenStream.value.getVideoTracks()[0]
    if (sTrack && sTrack.readyState === 'live') return sTrack
  }
  if (localStream.value) {
    const cTrack = localStream.value.getVideoTracks()[0]
    if (cTrack && cTrack.readyState === 'live') return cTrack
  }
  return null
}

const pushVideoTrackToPeers = async (track, stream) => {
  for (const [peerId, pc] of peerConnections.entries()) {
    const videoSender = pc.getSenders().find(s => s.track && s.track.kind === 'video')
      || pc.getSenders().find(s => !s.track && pc.getTransceivers().some(t => t.sender === s && t.receiver?.track?.kind === 'video'))
    if (videoSender) {
      await videoSender.replaceTrack(track)
    } else if (track && stream) {
      pc.addTrack(track, stream)
      await createAndSendOffer(peerId)
    }
  }
}

const toggleAudio = () => {
  if (!localStream.value) return
  const next = !localAudioEnabled.value
  for (const track of localStream.value.getAudioTracks()) {
    track.enabled = next
  }
  localAudioEnabled.value = next
  sendMediaState()
}

const toggleVideo = async () => {
  if (!localStream.value) return
  const existingTracks = localStream.value.getVideoTracks()
  const next = !localVideoEnabled.value

  if (next && existingTracks.length === 0) {
    try {
      const camStream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 1280 }, height: { ideal: 720 } }
      })
      const camTrack = camStream.getVideoTracks()[0]
      localStream.value.addTrack(camTrack)
      localVideoEnabled.value = true
      if (!isScreenSharing.value) {
        await pushVideoTrackToPeers(camTrack, localStream.value)
      }
    } catch (err) {
      Notify.create({ type: 'warning', message: 'Unable to access camera' })
      return
    }
  } else {
    for (const track of existingTracks) {
      track.enabled = next
    }
    localVideoEnabled.value = next
  }
  sendMediaState()
}

const toggleScreenShare = async () => {
  if (isScreenSharing.value) {
    await stopScreenShare()
    return
  }

  try {
    const captured = await navigator.mediaDevices.getDisplayMedia({
      video: { cursor: 'always' },
      audio: false
    })
    const screenTrack = captured.getVideoTracks()[0]
    if (!screenTrack) return

    screenStream.value = captured
    isScreenSharing.value = true

    screenTrack.onended = () => {
      stopScreenShare()
    }

    await pushVideoTrackToPeers(screenTrack, captured)
    sendMediaState()
  } catch (err) {
    if (err?.name !== 'AbortError' && err?.name !== 'NotAllowedError') {
      Notify.create({ type: 'negative', message: 'Screen sharing failed' })
    }
  }
}

const stopScreenShare = async () => {
  if (!isScreenSharing.value && !screenStream.value) return
  isScreenSharing.value = false
  if (screenStream.value) {
    for (const t of screenStream.value.getTracks()) {
      t.onended = null
      t.stop()
    }
    screenStream.value = null
  }
  const cameraTrack = localStream.value?.getVideoTracks()?.[0] || null
  await pushVideoTrackToPeers(cameraTrack, localStream.value)
  sendMediaState()
}

const sendMediaState = () => {
  if (!activeCallRoomId.value) return
  sendWs({
    type: 'MEDIA_STATE',
    roomId: activeCallRoomId.value,
    audioEnabled: localAudioEnabled.value,
    videoEnabled: localVideoEnabled.value,
    screenSharing: isScreenSharing.value
  })
}

const leaveCall = async () => {
  const roomId = activeCallRoomId.value
  if (roomId) {
    sendWs({ type: 'CALL_LEAVE', roomId })
  }
  cleanupCallState()
}

const cleanupCallState = () => {
  inCall.value = false
  callExpanded.value = false
  activeCallRoomId.value = null
  activeCallRoomName.value = ''
  isScreenSharing.value = false

  if (callTimer) {
    clearInterval(callTimer)
    callTimer = null
  }
  callSeconds.value = 0
  callStartedAt.value = null

  if (screenStream.value) {
    for (const t of screenStream.value.getTracks()) {
      t.onended = null
      t.stop()
    }
    screenStream.value = null
  }
  if (localStream.value) {
    for (const t of localStream.value.getTracks()) t.stop()
    localStream.value = null
  }
  for (const pc of peerConnections.values()) {
    pc.close()
  }
  peerConnections.clear()
  pendingIceCandidates.clear()
  remoteParticipants.value = {}
}

const startCallTimer = () => {
  if (callTimer) clearInterval(callTimer)
  callStartedAt.value = Date.now()
  callSeconds.value = 0
  callTimer = setInterval(() => {
    callSeconds.value = Math.floor((Date.now() - callStartedAt.value) / 1000)
  }, 1000)
}

onMounted(async () => {
  await loadInitialData()
  connectWebSocket()
})

onBeforeUnmount(() => {
  isDestroyed = true
  if (inCall.value) {
    leaveCall()
  }
  if (reconnectTimer) clearTimeout(reconnectTimer)
  if (heartbeatTimer) clearInterval(heartbeatTimer)
  if (typingTimeout) clearTimeout(typingTimeout)
  if (ws) ws.close()
})
</script>

<style scoped>
.min-h-screen {
  min-height: 100vh;
}
.bg-slate-900 {
  background-color: #0f172a !important;
}
.bg-slate-800 {
  background-color: #1e293b !important;
}
.bg-slate-700 {
  background-color: #334155 !important;
}
.custom-field :deep(.q-field__control) {
  background: #0f172a !important;
  border-radius: 8px !important;
}
.custom-field :deep(.q-field__native),
.custom-field :deep(.q-field__input) {
  color: #ffffff !important;
  caret-color: #ffffff !important;
}
.custom-field :deep(.q-field__native::placeholder),
.custom-field :deep(.q-field__input::placeholder) {
  color: #94a3b8 !important;
  opacity: 1 !important;
}
.bg-slate-900-50 {
  background-color: rgba(15, 23, 42, 0.6);
}
.border-glass {
  border: 1px solid rgba(255, 255, 255, 0.08);
}
.border-bottom {
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
}
.border-top {
  border-top: 1px solid rgba(255, 255, 255, 0.08);
}
.rounded-card {
  border-radius: 12px;
}
.rounded-btn {
  border-radius: 8px;
}
.style-chat-container {
  height: calc(100vh - 175px);
  min-height: 540px;
}
.active-channel {
  background-color: rgba(99, 102, 241, 0.22);
  color: #ffffff;
}
.min-width-auto {
  min-width: auto;
}
.bg-indigo-500-10 {
  background: rgba(99, 102, 241, 0.15);
}

.call-stage {
  background: #0b1220;
  max-height: 360px;
  overflow-y: auto;
}
.call-stage-expanded {
  max-height: none;
  flex: 1 1 auto;
}
.video-tile {
  position: relative;
  background: #111827;
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 10px;
  overflow: hidden;
  height: 165px;
}
.spotlight-tile {
  height: 260px;
  border-color: #38bdf8;
}
.call-stage-expanded .spotlight-tile {
  height: 380px;
}
.screen-active-border {
  border: 2px solid #38bdf8;
}
.video-element {
  width: 100%;
  height: 100%;
  object-fit: cover;
  background: #000000;
}
.contain-video {
  object-fit: contain;
}
.mirror-video {
  transform: scaleX(-1);
}
.video-avatar-fallback {
  width: 100%;
  height: 100%;
  background: radial-gradient(circle at center, #1e293b 0%, #0f172a 100%);
}
.tile-overlay {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  padding: 4px 8px;
  background: linear-gradient(transparent, rgba(0, 0, 0, 0.75));
}
.chat-attachment-img {
  max-width: 240px;
  max-height: 180px;
  border-radius: 8px;
  border: 1px solid rgba(255, 255, 255, 0.12);
}

@media (max-width: 1023px) {
  .style-chat-container {
    height: auto;
    min-height: 600px;
  }
}
</style>
