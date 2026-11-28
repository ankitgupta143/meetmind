# MeetMind responsive audit

Inventory recorded before layout changes. Browser verification is tracked by route and scenario below. Individual components inherit coverage only when their actual state is exercised.

## Findings and changes

| Area | Root cause | Responsive change |
|---|---|---|
| iPhone SE dashboard | A title, status pill, and short action shared shrinking flex rows. Inherited long-text wrapping split control labels. | Meeting cards now separate status and title on phones. Badges and View all keep their intrinsic width. Recent meeting cards use keyboard-accessible links. |
| iPhone SE chat table | Auto table layout tried to fit every column into a narrow chat message. | Tables keep readable column widths and horizontal scrolling stays within a keyboard-focusable region. Code blocks retain their own scroll area. |
| Application and public navigation | Fixed width and height competed with the mobile header and browser chrome. | Base UI drawers manage focus, Escape, outside dismissal, and scroll locking. Navigation closes at its desktop breakpoint and long account names no longer compress header actions. |
| Meeting workspace | The multi-column sidebar and fixed recording player left too little usable width. | Phones and tablets use a section selector. The desktop sidebar is retained at wider widths. The player has a compact layout, keyboard seeking, and touch-accessible volume. |
| Chat and analytics | Large minimum heights and rigid card internals reduced usable space. | Chats use dynamic height and bounded message scrolling. Analytics chart containers can shrink and long speaker ticks abbreviate while tooltip and detail content retain the name. |
| Forms and overlays | Many dialogs had static viewport heights and small touch fields. | Shared dialog sizing uses the dynamic viewport and safe areas. Form inputs keep a mobile-friendly font size. Legacy dialogs trap Tab and restore focus. Upload and export use Base UI dialog primitives. |

The inventory lists the original frontend source files and the shared panel added during the audit. The static scan identifies layout, intrinsic width, overlay, form, scrolling, and chart patterns. A route-level browser check does not verify every conditional descendant. Inactive source retained by the project is inventoried separately from rendered pages.

## Browser scenario matrix

Chromium 157 rendered the actual Next.js app in a separate local preview. The preview used disposable API fixtures and local Geist font files. No production application data or provider accounts were used.

The first sweep recorded **461 viewport measurements**. A follow-up recorded **120 measurements with zero page-level overflow findings and zero runner errors**. The first sweep caught landing-page overflow from fixed decorative widths. The final retest covered the landing page at all 18 sizes. The desktop player was also checked by bounding rectangle because a fixed element can extend beyond the viewport without increasing document scroll width.

The 18 viewport configurations were 320×568, 360×800, 375×667, 390×844, 393×852, 412×915, 430×932, 640×850, 768×1024, 820×1180, 1024×768, 1280×720, 1366×768, 1440×900, 1920×1080, 2560×1440, 667×375, and 844×390.

| Scenario | Distinct measured sizes | Verification |
|---|---|---|
| Recent Meetings with long titles and statuses | 3 | Focused interaction or regression check |
| Global AI chat with a wide Markdown table | 3 | Focused interaction or regression check |
| Landing page | 18 | Fixture route rendered and measured |
| public menu | 1 | Focused interaction or regression check |
| /login | 18 | Fixture route rendered and measured |
| /register | 18 | Fixture route rendered and measured |
| /forgot-password | 18 | Fixture route rendered and measured |
| /reset-password?token=fixture | 18 | Fixture route rendered and measured |
| /verify-email | 18 | Fixture route rendered and measured |
| OAuth callback with a fixture error (redirect path) | 18 | Fixture route rendered and measured |
| Unknown URL while signed out (login redirect) | 18 | Fixture route rendered and measured |
| signed-out route guard | 18 | Fixture route rendered and measured |
| /dashboard | 18 | Fixture route rendered and measured |
| /meetings | 18 | Fixture route rendered and measured |
| /search?q=planning | 18 | Fixture route rendered and measured |
| /settings | 18 | Fixture route rendered and measured |
| /profile | 18 | Fixture route rendered and measured |
| /integrations | 18 | Fixture route rendered and measured |
| /ai-assistant | 18 | Fixture route rendered and measured |
| chat history | 1 | Focused interaction or regression check |
| Meeting header, workspace selector, summary, and player | 18 | Fixture route rendered and measured |
| meeting transcript | 18 | Fixture route rendered and measured |
| meeting actions | 18 | Fixture route rendered and measured |
| meeting decisions | 18 | Fixture route rendered and measured |
| meeting analytics | 18 | Fixture route rendered and measured |
| meeting assistant | 18 | Fixture route rendered and measured |
| app navigation drawer | 2 | Focused interaction or regression check |
| upload dialog | 1 | Focused interaction or regression check |
| export drawer | 2 | Focused interaction or regression check |
| dashboard empty | 18 | Fixture route rendered and measured |
| dashboard error | 18 | Fixture route rendered and measured |
| Dashboard in explicit light theme | 18 | Fixture route rendered and measured |
| new account onboarding | 18 | Fixture route rendered and measured |
| onboarding second step | 1 | Focused interaction or regression check |
| /workspace | 18 | Fixture route rendered and measured |
| signed-in not-found | 18 | Fixture route rendered and measured |
| upload processing state | 1 | Focused interaction or regression check |

At 375×667 the dashboard badge remained one line, the table headers kept their columns, and scrolling the table exposed its last column. Additional assertions covered drawer dismissal, onboarding progression, the fixture upload-to-processing-to-recap flow, and keeping the player inside the viewport at 1024, 1280, 1440, and 2560 pixels.

## Checks and remaining coverage

- All 19 backend tests passed. Frontend source lint passed with the existing Next.js warning on the profile avatar image. JavaScript and JSX parsed, and Git diff checks passed.
- The ordinary Turbopack build did not finish during the first run. A webpack production build with local Geist fixtures compiled successfully and generated all 19 pages after the earlier Windows output-directory permission error was resolved.
- Live signup email delivery, third-party OAuth, real transcription and storage, the physical iOS keyboard, other browser engines, and every conditional dialog and error combination remain unverified. The fixture upload proves the frontend flow only.
- About, contact, privacy, and terms have no dedicated routes in the reviewed tree. Disabled connector and archived marketing components are recorded in the inventory without claiming they rendered.

## Screenshots

- [Recent Meetings at 375×667](responsive-screenshots/recent-meetings-375.png)
- [Assistant table at 375×667](responsive-screenshots/assistant-table-375.png)
- [Assistant table horizontally scrolled](responsive-screenshots/assistant-table-scrolled-375.png)
- [Mobile meeting workspace](responsive-screenshots/meeting-mobile.png)
- [Desktop meeting workspace](responsive-screenshots/meeting-desktop.png)
- [Upload dialog at 320×568](responsive-screenshots/upload-mobile.png)

## Source inventory

| Source | Discovered | Static layout signals | Resolution | Mobile | Tablet | Desktop |
|---|---|---|---|---|---|---|
| `frontend/src/app/(auth)/auth/callback/page.jsx` | Yes | No matching layout signals | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/app/(auth)/forgot-password/page.jsx` | Yes | No matching layout signals | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/app/(auth)/layout.jsx` | Yes | No matching layout signals | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/app/(auth)/login/page.jsx` | Yes | No matching layout signals | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/app/(auth)/register/page.jsx` | Yes | No matching layout signals | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/app/(auth)/reset-password/page.jsx` | Yes | No matching layout signals | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/app/(auth)/verify-email/page.jsx` | Yes | No matching layout signals | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/app/ai-assistant/page.js` | Yes | No matching layout signals | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/app/dashboard/page.jsx` | Yes | layout | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/app/globals.css` | Yes | scroll | Layout or interaction improved | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/app/integrations/page.jsx` | Yes | No matching layout signals | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/app/layout.js` | Yes | No matching layout signals | Layout or interaction improved | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/app/meetings/[id]/page.jsx` | Yes | No matching layout signals | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/app/meetings/page.jsx` | Yes | No matching layout signals | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/app/not-found.jsx` | Yes | layout, viewport, form | Layout or interaction improved | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/app/onboarding/page.jsx` | Yes | No matching layout signals | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/app/page.js` | Yes | No matching layout signals | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/app/profile/page.js` | Yes | No matching layout signals | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/app/search/page.js` | Yes | No matching layout signals | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/app/settings/page.jsx` | Yes | No matching layout signals | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/app/workspace/page.jsx` | Yes | No matching layout signals | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/ai-assistant/AIAssistant.jsx` | Yes | scroll | Layout or interaction improved | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/ai-assistant/ChatHeader.jsx` | Yes | No matching layout signals | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/ai-assistant/ChatInput.jsx` | Yes | No matching layout signals | Layout or interaction improved | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/ai-assistant/ChatMessages.jsx` | Yes | scroll | Layout or interaction improved | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/ai-assistant/constants/prompts.js` | Yes | No matching layout signals | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/ai-assistant/EmptyConversation.jsx` | Yes | No matching layout signals | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/ai-assistant/hooks/useAssistantChat.js` | Yes | No matching layout signals | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/ai-assistant/index.js` | Yes | No matching layout signals | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/ai-assistant/MarkdownRenderer.jsx` | Yes | layout, scroll | Layout or interaction improved | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/ai-assistant/MessageBubble.jsx` | Yes | No matching layout signals | Layout or interaction improved | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/ai-assistant/PromptSuggestions.jsx` | Yes | layout | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/ai-assistant/TypingIndicator.jsx` | Yes | No matching layout signals | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/auth/AuthDivider.jsx` | Yes | No matching layout signals | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/auth/AuthLayout.jsx` | Yes | layout, viewport | Layout or interaction improved | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/auth/AuthSidePanel.jsx` | Yes | layout | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/auth/constants.js` | Yes | No matching layout signals | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/auth/ForgotPasswordForm.jsx` | Yes | form | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/auth/index.js` | Yes | No matching layout signals | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/auth/LoginForm.jsx` | Yes | form | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/auth/OAuthButtons.jsx` | Yes | No matching layout signals | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/auth/PasswordInput.jsx` | Yes | form | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/auth/PasswordStrength.jsx` | Yes | No matching layout signals | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/auth/RegisterForm.jsx` | Yes | layout, form | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/auth/RememberMe.jsx` | Yes | form | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/auth/ResetPasswordForm.jsx` | Yes | form | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/auth/services/auth.service.js` | Yes | No matching layout signals | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/auth/SocialButton.jsx` | Yes | No matching layout signals | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/auth/validation/login.schema.js` | Yes | No matching layout signals | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/auth/validation/register.schema.js` | Yes | No matching layout signals | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/auth/VerifyEmailCard.jsx` | Yes | form | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/dashboard/AIInsights.jsx` | Yes | layout | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/dashboard/ContinueWorking.jsx` | Yes | layout | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/dashboard/HeroSection.jsx` | Yes | layout | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/dashboard/hooks/useDashboardData.js` | Yes | No matching layout signals | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/dashboard/QuickStats.jsx` | Yes | layout | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/dashboard/RecentMeetings.jsx` | Yes | layout | Layout or interaction improved | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/dashboard/UpcomingMeetings.jsx` | Yes | layout | Layout or interaction improved | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/export/export.constants.js` | Yes | No matching layout signals | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/export/export.service.js` | Yes | No matching layout signals | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/export/export.utils.js` | Yes | No matching layout signals | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/export/ExportDrawer.jsx` | Yes | overlay, scroll | Layout or interaction improved | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/export/ExportFooter.jsx` | Yes | No matching layout signals | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/export/ExportFormats.jsx` | Yes | form | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/export/ExportHeader.jsx` | Yes | No matching layout signals | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/export/ExportOptions.jsx` | Yes | form | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/export/ExportSettings.jsx` | Yes | form | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/export/FileNameInput.jsx` | Yes | form | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/export/index.js` | Yes | No matching layout signals | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/global-ai/ChatInput.jsx` | Yes | No matching layout signals | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/global-ai/data/assistantData.js` | Yes | No matching layout signals | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/global-ai/EmptyState.jsx` | Yes | scroll | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/global-ai/GlobalAIAssistant.jsx` | Yes | layout, scroll | Layout or interaction improved | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/global-ai/hooks/useGlobalAssistant.js` | Yes | No matching layout signals | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/global-ai/index.js` | Yes | No matching layout signals | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/global-ai/PromptGrid.jsx` | Yes | layout | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/global-ai/services/globalAssistantService.js` | Yes | No matching layout signals | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/global-ai/Sidebar.jsx` | Yes | layout, scroll, form | Layout or interaction improved | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/global-ai/SourceCitations.jsx` | Yes | layout | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/integrations/ConnectButton.jsx` | Yes | No matching layout signals | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/integrations/ConnectedBadge.jsx` | Yes | No matching layout signals | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/integrations/data/integrations.js` | Yes | No matching layout signals | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/integrations/index.js` | Yes | No matching layout signals | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/integrations/IntegrationCard.jsx` | Yes | No matching layout signals | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/integrations/IntegrationDrawer.jsx` | Yes | overlay, scroll, form | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/integrations/IntegrationHeader.jsx` | Yes | No matching layout signals | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/integrations/IntegrationPage.jsx` | Yes | No matching layout signals | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/integrations/IntegrationSearch.jsx` | Yes | form | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/integrations/IntegrationSection.jsx` | Yes | layout | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/integrations/services/integration.service.js` | Yes | No matching layout signals | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/landing/AIShowcase.jsx` | Yes | layout | Layout or interaction improved | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/landing/constants.js` | Yes | No matching layout signals | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/landing/CTASection.jsx` | Yes | layout | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/landing/data/faq.js` | Yes | No matching layout signals | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/landing/data/features.js` | Yes | No matching layout signals | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/landing/data/pricing.js` | Yes | No matching layout signals | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/landing/data/testimonials.js` | Yes | No matching layout signals | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/landing/FAQSection.jsx` | Yes | No matching layout signals | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/landing/FeaturesSection.jsx` | Yes | layout | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/landing/Footer.jsx` | Yes | layout | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/landing/HeroSection.jsx` | Yes | layout | Layout or interaction improved | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/landing/HowItWorks.jsx` | Yes | layout | Layout or interaction improved | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/landing/index.js` | Yes | No matching layout signals | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/landing/LandingPage.jsx` | Yes | viewport, overlay | Layout or interaction improved | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/landing/Navbar.jsx` | Yes | No matching layout signals | Layout or interaction improved | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/landing/PricingSection.jsx` | Yes | layout | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/landing/ProductPreview.jsx` | Yes | layout | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/landing/services/landing.service.js` | Yes | No matching layout signals | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/landing/Testimonials.jsx` | Yes | layout | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/landing/TrustedCompanies.jsx` | Yes | layout | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/layout/AppLayout.jsx` | Yes | layout, viewport, scroll | Layout or interaction improved | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/layout/MainContent.jsx` | Yes | No matching layout signals | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/layout/Navbar.jsx` | Yes | form | Layout or interaction improved | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/layout/Sidebar.jsx` | Yes | overlay | Layout or interaction improved | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/meetings/ActionItems.jsx` | Yes | layout, overlay, scroll, form | Layout or interaction improved | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/meetings/AISummary.jsx` | Yes | layout | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/meetings/analytics/AIBreakdown.jsx` | Yes | layout | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/meetings/analytics/MeetingTimeline.jsx` | Yes | No matching layout signals | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/meetings/analytics/OverviewCards.jsx` | Yes | layout | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/meetings/analytics/SentimentTrend.jsx` | Yes | No matching layout signals | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/meetings/analytics/SpeakerParticipation.jsx` | Yes | layout, chart | Layout or interaction improved | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/meetings/analytics/TopicsDiscussed.jsx` | Yes | layout | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/meetings/Analytics.jsx` | Yes | No matching layout signals | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/meetings/Decisions.jsx` | Yes | layout, overlay, form | Layout or interaction improved | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/meetings/MeetingCard.jsx` | Yes | layout | Layout or interaction improved | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/meetings/MeetingDetailsHeader.jsx` | Yes | layout | Layout or interaction improved | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/meetings/MeetingsHeader.jsx` | Yes | layout | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/meetings/MeetingSidebar.jsx` | Yes | No matching layout signals | Layout or interaction improved | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/meetings/MeetingsList.jsx` | Yes | No matching layout signals | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/meetings/MeetingsToolbar.jsx` | Yes | form | Layout or interaction improved | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/meetings/MeetingWorkspace.jsx` | Yes | layout | Layout or interaction improved | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/meetings/modals/AddActionItemModal.jsx` | Yes | layout, overlay, scroll, form | Layout or interaction improved | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/meetings/modals/AddDecisionModal.jsx` | Yes | layout, overlay, scroll, form | Layout or interaction improved | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/meetings/modals/DeleteMeetingModal.jsx` | Yes | overlay, scroll | Layout or interaction improved | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/meetings/modals/EditMeetingModal.jsx` | Yes | overlay, scroll, form | Layout or interaction improved | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/meetings/modals/ImportGoogleMeetModal.jsx` | Yes | overlay, scroll, form | Layout or interaction improved | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/meetings/modals/PostToSlackModal.jsx` | Yes | overlay, scroll, form | Layout or interaction improved | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/meetings/modals/SpeakerRenameModal.jsx` | Yes | layout, overlay, scroll, form | Layout or interaction improved | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/meetings/modals/SyncTasksModal.jsx` | Yes | layout, overlay, scroll, form | Layout or interaction improved | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/meetings/player/MeetingAudioPlayer.jsx` | Yes | layout, form | Layout or interaction improved | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/meetings/Transcript.jsx` | Yes | layout, scroll, form | Layout or interaction improved | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/notifications/index.js` | Yes | No matching layout signals | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/notifications/notification.constant.js` | Yes | No matching layout signals | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/notifications/notification.service.js` | Yes | No matching layout signals | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/notifications/NotificationDrawer.jsx` | Yes | overlay, scroll | Layout or interaction improved | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/notifications/NotificationEmpty.jsx` | Yes | No matching layout signals | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/notifications/NotificationFilters.jsx` | Yes | No matching layout signals | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/notifications/NotificationHeader.jsx` | Yes | No matching layout signals | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/notifications/NotificationItem.jsx` | Yes | layout | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/notifications/NotificationSkeleton.jsx` | Yes | No matching layout signals | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/onboarding/data/onboarding.js` | Yes | No matching layout signals | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/onboarding/index.js` | Yes | No matching layout signals | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/onboarding/OnboardingPage.jsx` | Yes | layout, viewport, form | Layout or interaction improved | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/onboarding/services/onboarding.service.js` | Yes | No matching layout signals | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/profile/data/profile.js` | Yes | No matching layout signals | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/profile/index.js` | Yes | No matching layout signals | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/profile/PersonalInformation.jsx` | Yes | layout, form | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/profile/ProfileActions.jsx` | Yes | No matching layout signals | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/profile/ProfileActivity.jsx` | Yes | No matching layout signals | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/profile/ProfileAvatar.jsx` | Yes | overlay, form | Layout or interaction improved | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/profile/ProfileHeader.jsx` | Yes | No matching layout signals | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/profile/ProfilePage.jsx` | Yes | layout | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/profile/ProfileSecurity.jsx` | Yes | No matching layout signals | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/profile/ProfileStats.jsx` | Yes | layout | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/profile/services/profile.service.js` | Yes | No matching layout signals | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/providers/ThemeProvider.jsx` | Yes | No matching layout signals | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/search/EmptySearch.jsx` | Yes | No matching layout signals | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/search/hooks/useSearch.js` | Yes | No matching layout signals | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/search/index.js` | Yes | No matching layout signals | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/search/RecentSearches.jsx` | Yes | No matching layout signals | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/search/SearchCard.jsx` | Yes | layout | Layout or interaction improved | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/search/SearchFilters.jsx` | Yes | layout | Layout or interaction improved | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/search/SearchHeader.jsx` | Yes | No matching layout signals | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/search/SearchInput.jsx` | Yes | form | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/search/SearchResults.jsx` | Yes | No matching layout signals | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/search/SearchSection.jsx` | Yes | No matching layout signals | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/search/SearchWorkspace.jsx` | Yes | No matching layout signals | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/settings/modals/ActiveSessionsModal.jsx` | Yes | overlay, scroll | Layout or interaction improved | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/settings/modals/ChangePasswordModal.jsx` | Yes | overlay, form | Layout or interaction improved | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/settings/modals/StorageEncryptionModal.jsx` | Yes | overlay | Layout or interaction improved | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/settings/modals/TwoFactorModal.jsx` | Yes | layout, overlay, form | Layout or interaction improved | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/settings/services/settings.service.js` | Yes | No matching layout signals | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/settings/SettingsPage.jsx` | Yes | layout, form | Layout or interaction improved | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/ui/avatar.jsx` | Yes | No matching layout signals | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/ui/Button.jsx` | Yes | No matching layout signals | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/ui/Card.jsx` | Yes | layout | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/ui/dropdown-menu.jsx` | Yes | layout, overlay, scroll | Layout or interaction improved | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/ui/empty-state.jsx` | Yes | No matching layout signals | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/ui/error-state.jsx` | Yes | No matching layout signals | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/ui/Input.jsx` | Yes | layout | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/ui/loading-state.jsx` | Yes | No matching layout signals | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/ui/separator.jsx` | Yes | No matching layout signals | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/ui/sheet.jsx` | Yes | overlay | Layout or interaction improved | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/ui/tooltip.jsx` | Yes | No matching layout signals | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/upload/AIProcessing.jsx` | Yes | No matching layout signals | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/upload/UploadDropzone.jsx` | Yes | layout, form | Layout or interaction improved | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/upload/UploadMeetingModal.jsx` | Yes | overlay, scroll | Layout or interaction improved | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/upload/UploadProgress.jsx` | Yes | layout | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/upload/UploadSuccess.jsx` | Yes | No matching layout signals | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/workspace/cards/ActivityCard.jsx` | Yes | layout | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/workspace/cards/TemplateCard.jsx` | Yes | No matching layout signals | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/workspace/cards/WorkspaceCard.jsx` | Yes | No matching layout signals | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/workspace/data/workspaceData.js` | Yes | No matching layout signals | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/workspace/hooks/useWorkspace.js` | Yes | No matching layout signals | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/workspace/index.js` | Yes | No matching layout signals | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/workspace/modals/TemplateModal.jsx` | Yes | overlay, scroll, form | Layout or interaction improved | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/workspace/sections/DraftEmails.jsx` | Yes | No matching layout signals | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/workspace/sections/FavoriteMeetings.jsx` | Yes | No matching layout signals | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/workspace/sections/RecentActivity.jsx` | Yes | No matching layout signals | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/workspace/sections/SavedChats.jsx` | Yes | No matching layout signals | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/workspace/sections/SavedReports.jsx` | Yes | No matching layout signals | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/workspace/sections/Templates.jsx` | Yes | layout | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/workspace/services/workspaceService.js` | Yes | No matching layout signals | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/workspace/WorkspaceGrid.jsx` | Yes | layout, scroll, form | Layout or interaction improved | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/workspace/WorkspaceHeader.jsx` | Yes | layout | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/workspace/WorkspacePage.jsx` | Yes | layout | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/workspace/WorkspaceStats.jsx` | Yes | layout | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/constants/meeting.js` | Yes | No matching layout signals | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/constants/upload.js` | Yes | No matching layout signals | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/context/AuthContext.jsx` | Yes | No matching layout signals | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/context/ExportDrawerContext.jsx` | Yes | No matching layout signals | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/context/MeetingAudioContext.jsx` | Yes | No matching layout signals | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/context/UploadModalContext.jsx` | Yes | No matching layout signals | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/lib/api.js` | Yes | No matching layout signals | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/lib/utils.js` | Yes | No matching layout signals | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/lib/validation.js` | Yes | No matching layout signals | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/utils/meeting.js` | Yes | No matching layout signals | Static scan complete; no edit | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/src/components/ui/responsive-dialog-panel.jsx` | Added during audit | overlay, focus | New shared dialog panel | See scenario matrix | See scenario matrix | See scenario matrix |
| `frontend/public/file.svg` | Yes | Static asset | Inventory only | Not separately verified | Not separately verified | Not separately verified |
| `frontend/public/globe.svg` | Yes | Static asset | Inventory only | Not separately verified | Not separately verified | Not separately verified |
| `frontend/public/next.svg` | Yes | Static asset | Inventory only | Not separately verified | Not separately verified | Not separately verified |
| `frontend/public/vercel.svg` | Yes | Static asset | Inventory only | Not separately verified | Not separately verified | Not separately verified |
| `frontend/public/window.svg` | Yes | Static asset | Inventory only | Not separately verified | Not separately verified | Not separately verified |
| `frontend/src/app/favicon.ico` | Yes | Static asset | Inventory only | Not separately verified | Not separately verified | Not separately verified |
