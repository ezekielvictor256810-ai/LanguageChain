;; token-manager.clar
;; TokenManager: Fungible Token for LanguageChain
;; Manages LanguageTokens for rewarding learning progress and facilitating lesson payments.

;; Constants
(define-constant CONTRACT_OWNER tx-sender)
(define-constant ERR_UNAUTHORIZED (err u100))
(define-constant ERR_PAUSED (err u101))
(define-constant ERR_INVALID_AMOUNT (err u102))
(define-constant ERR_INVALID_RECIPIENT (err u103))
(define-constant ERR_INVALID_MINTER (err u104))
(define-constant ERR_ALREADY_REGISTERED (err u105))
(define-constant ERR_METADATA_TOO_LONG (err u106))
(define-constant ERR_INSUFFICIENT_BALANCE (err u107))
(define-constant ERR_NOT_OWNER (err u108))
(define-constant ERR_INVALID_METADATA (err u109))
(define-constant ERR_INVALID_PRINCIPAL (err u110))
(define-constant MAX_METADATA_LEN u500)
(define-constant MAX_SUPPLY u1000000000) ;; 1 billion tokens

;; Fungible Token Definition
(define-fungible-token language-token MAX_SUPPLY)

;; Data Variables
(define-data-var total-supply uint u0)
(define-data-var contract-paused bool false)
(define-data-var admin principal CONTRACT_OWNER)
(define-data-var mint-counter uint u0)

;; Data Maps
(define-map balances principal uint)
(define-map minters principal bool)
(define-map mint-records
  { token-id: uint }
  { amount: uint, recipient: principal, metadata: (string-utf8 500), timestamp: uint })

;; Read-Only Functions
(define-read-only (get-name)
  (ok "LanguageToken"))

(define-read-only (get-symbol)
  (ok "LT"))

(define-read-only (get-decimals)
  (ok u6)) ;; 6 decimal places for micro-rewards

(define-read-only (get-total-supply)
  (ok (var-get total-supply)))

(define-read-only (get-balance (account principal))
  (ok (default-to u0 (map-get? balances account))))

(define-read-only (get-mint-record (token-id uint))
  (map-get? mint-records { token-id: token-id }))

(define-read-only (is-minter (account principal))
  (default-to false (map-get? minters account)))

(define-read-only (is-paused)
  (var-get contract-paused))

(define-read-only (get-admin)
  (ok (var-get admin)))

(define-read-only (get-mint-counter)
  (ok (var-get mint-counter)))

;; Private Functions
(define-private (is-admin (caller principal))
  (is-eq caller (var-get admin)))

(define-private (validate-principal (principal-to-check principal))
  ;; Ensure principal is not contract owner or zero address
  (if (or (is-eq principal-to-check CONTRACT_OWNER) (is-eq principal-to-check 'SP000000000000000000002Q6VF78))
      (err ERR_INVALID_PRINCIPAL)
      (ok true)))

(define-private (validate-metadata (metadata (string-utf8 500)))
  ;; Validate metadata length and non-emptiness
  ;; Note: Clarity's type system ensures string-utf8 is valid; we only check length
  (begin
    (asserts! (> (len metadata) u0) ERR_INVALID_METADATA)
    (asserts! (<= (len metadata) MAX_METADATA_LEN) ERR_METADATA_TOO_LONG)
    (ok true)))

;; Public Functions
(define-public (set-admin (new-admin principal))
  (begin
    (asserts! (is-admin tx-sender) ERR_UNAUTHORIZED)
    ;; Validate new-admin; safe as Clarity ensures principal type
    (try! (validate-principal new-admin))
    (var-set admin new-admin)
    (ok true)))

(define-public (pause-contract)
  (begin
    (asserts! (is-admin tx-sender) ERR_UNAUTHORIZED)
    (var-set contract-paused true)
    (ok true)))

(define-public (unpause-contract)
  (begin
    (asserts! (is-admin tx-sender) ERR_UNAUTHORIZED)
    (var-set contract-paused false)
    (ok true)))

(define-public (add-minter (minter principal))
  (begin
    (asserts! (is-admin tx-sender) ERR_UNAUTHORIZED)
    ;; Validate minter; safe as Clarity ensures principal type
    (try! (validate-principal minter))
    (asserts! (not (is-minter minter)) ERR_ALREADY_REGISTERED)
    (map-set minters minter true)
    (ok true)))

(define-public (remove-minter (minter principal))
  (begin
    (asserts! (is-admin tx-sender) ERR_UNAUTHORIZED)
    ;; Validate minter; safe as Clarity ensures principal type
    (try! (validate-principal minter))
    (map-set minters minter false)
    (ok true)))

(define-public (mint (amount uint) (recipient principal) (metadata (string-utf8 500)))
  (begin
    (asserts! (not (var-get contract-paused)) ERR_PAUSED)
    (asserts! (is-minter tx-sender) ERR_INVALID_MINTER)
    (asserts! (> amount u0) ERR_INVALID_AMOUNT)
    ;; Validate recipient and metadata; safe as Clarity ensures type correctness
    (try! (validate-principal recipient))
    (asserts! (<= (+ (var-get total-supply) amount) MAX_SUPPLY) ERR_INVALID_AMOUNT)
    (try! (validate-metadata metadata))
    (let
      ((current-balance (default-to u0 (map-get? balances recipient)))
       (new-token-id (+ (var-get mint-counter) u1)))
      (map-set mint-records
        { token-id: new-token-id }
        { amount: amount, recipient: recipient, metadata: metadata, timestamp: block-height })
      (map-set balances recipient (+ current-balance amount))
      (var-set total-supply (+ (var-get total-supply) amount))
      (var-set mint-counter new-token-id)
      (try! (ft-mint? language-token amount recipient))
      (ok true))))

(define-public (transfer (amount uint) (sender principal) (recipient principal))
  (begin
    (asserts! (not (var-get contract-paused)) ERR_PAUSED)
    (asserts! (is-eq tx-sender sender) ERR_UNAUTHORIZED)
    (asserts! (> amount u0) ERR_INVALID_AMOUNT)
    ;; Validate recipient; safe as Clarity ensures principal type
    (try! (validate-principal recipient))
    (let
      ((sender-balance (default-to u0 (map-get? balances sender))))
      (asserts! (>= sender-balance amount) ERR_INSUFFICIENT_BALANCE)
      (map-set balances sender (- sender-balance amount))
      (map-set balances recipient
        (+ (default-to u0 (map-get? balances recipient)) amount))
      (try! (ft-transfer? language-token amount sender recipient))
      (ok true))))

(define-public (burn (amount uint))
  (begin
    (asserts! (not (var-get contract-paused)) ERR_PAUSED)
    (asserts! (> amount u0) ERR_INVALID_AMOUNT)
    (let
      ((sender-balance (default-to u0 (map-get? balances tx-sender))))
      (asserts! (>= sender-balance amount) ERR_INSUFFICIENT_BALANCE)
      (map-set balances tx-sender (- sender-balance amount))
      (var-set total-supply (- (var-get total-supply) amount))
      (try! (ft-burn? language-token amount tx-sender))
      (ok true))))
