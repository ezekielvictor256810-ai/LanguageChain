# 🌍 LanguageChain: Blockchain-Based Language Learning Tracker

Welcome to LanguageChain, a decentralized platform built on the Stacks blockchain to track and reward language learning progress while connecting learners with verified tutors. This project incentivizes consistent learning, ensures tutor credibility, and provides transparent progress tracking using Clarity smart contracts.

## ✨ Features

📚 **Track Learning Progress**: Log lessons, quizzes, and milestones with immutable records.  
🏆 **Reward Achievements**: Earn tokens for completing learning goals.  
✅ **Tutor Verification**: Verify tutor credentials to ensure quality education.  
🔄 **Token Incentives**: Redeem tokens for premium lessons or certifications.  
🌐 **Decentralized Transparency**: All progress and transactions are publicly verifiable.  
🔐 **Secure User Profiles**: Protect learner and tutor identities with blockchain security.  
📊 **Progress Analytics**: View detailed learning stats and milestones.  
🚫 **Prevent Fraud**: Ensure no duplicate accounts or fake progress.

## 🛠 How It Works

**For Learners**  
- Register a profile with a unique ID and public key.  
- Log completed lessons, quizzes, or milestones via the `log-progress` contract.  
- Earn `LanguageTokens` for hitting milestones (e.g., completing 10 lessons).  
- Redeem tokens for premium lessons or certifications through the `redeem-tokens` contract.  

**For Tutors**  
- Submit credentials for verification via the `verify-tutor` contract.  
- Offer lessons and earn tokens from learners.  
- Maintain a verified status to build trust.  

**For Verifiers**  
- Check learner progress via the `get-progress` contract.  
- Verify tutor credentials using the `check-tutor-status` contract.  

## 📜 Smart Contracts

Below are the 8 Clarity smart contracts powering LanguageChain:

<xaiArtifact artifact_id="47d41f9a-43ad-4678-9b24-b8e1076c2ebc" artifact_version_id="a4231c14-7437-49d9-991e-cd27d6095109" title="language-chain-contracts.md" contentType="text/markdown">

# LanguageChain Smart Contracts

## 1. UserRegistry
Manages learner and tutor registrations.  
- **Functions**:  
  - `register-user (principal, user-type, public-key)`: Registers a learner or tutor with a unique ID and public key.  
  - `get-user-details (principal)`: Retrieves user profile (type, registration timestamp).  
  - `update-user-profile (principal, new-public-key)`: Updates user’s public key.  
- **Purpose**: Ensures unique accounts and secure identity management.

## 2. TutorVerification
Handles tutor credential verification.  
- **Functions**:  
  - `submit-credentials (principal, credential-hash)`: Submits a hash of tutor credentials.  
  - `verify-tutor (principal, verifier)`: Marks tutor as verified by an authorized verifier.  
  - `check-tutor-status (principal)`: Returns tutor verification status.  
- **Purpose**: Ensures only qualified tutors offer lessons.

## 3. ProgressTracker
Logs and tracks learner progress.  
- **Functions**:  
  - `log-progress (principal, lesson-id, quiz-score, milestone)`: Records lesson completion or quiz results.  
  - `get-progress (principal)`: Retrieves a learner’s progress history.  
  - `validate-progress (principal, lesson-id)`: Ensures no duplicate progress entries.  
- **Purpose**: Maintains immutable learning records.

## 4. TokenManager
Manages `LanguageTokens` for rewards and payments.  
- **Functions**:  
  - `mint-tokens (principal, amount)`: Mints tokens for learners upon milestone completion.  
  - `transfer-tokens (sender, recipient, amount)`: Transfers tokens between users.  
  - `get-balance (principal)`: Checks token balance.  
- **Purpose**: Powers the reward and payment system.

## 5. LessonMarketplace
Facilitates lesson purchases between learners and tutors.  
- **Functions**:  
  - `list-lesson (tutor-principal, lesson-id, price)`: Lists a lesson for sale.  
  - `buy-lesson (learner-principal, tutor-principal, lesson-id)`: Purchases a lesson using tokens.  
  - `get-lesson-details (lesson-id)`: Retrieves lesson info (tutor, price).  
- **Purpose**: Enables decentralized lesson trading.

## 6. MilestoneRewards
Handles reward distribution for learning milestones.  
- **Functions**:  
  - `set-milestone (milestone-id, token-amount)`: Defines milestones and rewards.  
  - `claim-reward (principal, milestone-id)`: Awards tokens for completed milestones.  
  - `get-milestone-status (principal, milestone-id)`: Checks if a milestone is claimed.  
- **Purpose**: Incentivizes consistent learning.

## 7. CertificationIssuer
Issues blockchain-based certifications for completed courses.  
- **Functions**:  
  - `issue-certification (principal, course-id, cert-hash)`: Issues a certification with a unique hash.  
  - `verify-certification (principal, cert-hash)`: Verifies a certification’s authenticity.  
  - `get-certification-details (cert-hash)`: Retrieves certification details.  
- **Purpose**: Provides verifiable proof of learning achievements.

## 8. AnalyticsDashboard
Provides learning analytics for users.  
- **Functions**:  
  - `get-learning-stats (principal)`: Returns stats like lessons completed and average quiz scores.  
  - `get-leaderboard ()`: Lists top learners by progress.  
  - `update-stats (principal, lesson-id, score)`: Updates analytics after progress logging.  
- **Purpose**: Offers insights into learning progress.

## 🚀 Deployment

1. Deploy contracts on the Stacks blockchain using Clarity.  
2. Initialize `TokenManager` with an initial token supply.  
3. Set up milestones in `MilestoneRewards` (e.g., 10 lessons = 100 tokens).  
4. Register authorized verifiers for `TutorVerification`.  
5. Connect the frontend to interact with contracts via Stacks.js.

## 🔐 Security Considerations

- **Access Control**: Only authorized principals can call sensitive functions (e.g., `mint-tokens`, `verify-tutor`).  
- **Data Integrity**: Progress and certifications are immutable once logged.  
- **Duplicate Prevention**: Contracts validate against duplicate registrations or progress entries.  
- **Token Security**: Tokens are non-fungible and tied to user principals.

## 🌟 Why LanguageChain?

LanguageChain solves real-world problems:  
- **Transparency**: Immutable records ensure trust in progress and certifications.  
- **Incentivization**: Tokens motivate learners to stay consistent.  
- **Tutor Quality**: Verified tutors build learner confidence.  
- **Global Access**: Decentralized platform supports learners and tutors worldwide.

Start learning, teaching, and earning on LanguageChain today! 🚀

