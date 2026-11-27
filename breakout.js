// Gra Breakout na micro:bit - wersja końcowa
// 1. Wpisanie ID gracza (01-99): A - cyfra w dół, B - cyfra w górę, A+B - zatwierdzenie
//    najpierw cyfra dziesiątek, potem jedności
// 2. Gra: A - paletka w lewo, B - paletka w prawo, 3 życia
//    za każdy rozbity klocek 1 punkt, po rozbiciu wszystkich nowa, szybsza plansza
// 3. Po grze wynik jest wysyłany przez USB (serial) w formacie SCORE;ID;WYNIK

// stan programu: "ID" - wpisywanie ID, "GRA" - rozgrywka, "CZEKAJ" - wyświetlanie komunikatu
let state = ""

// wpisywanie ID
let digit = 0           // aktualnie wybierana cyfra
let tens = 0            // cyfra dziesiątek
let digitNumber = 0     // 1 - dziesiątki, 2 - jedności
let playerId = 0

// gra
let paddleX = 0         // lewa kolumna paletki (paletka ma 2 diody)
let ballX = 0
let ballY = 0
let dirX = 0            // kierunek piłki w poziomie: -1 lewo, 1 prawo
let dirY = 0            // kierunek piłki w pionie: -1 w górę, 1 w dół
let bricks: number[] = []   // klocki w górnym rzędzie, 1 = jest, 0 = rozbity
let score = 0
let lives = 0
let speed = 0           // czas jednego kroku piłki w ms
let ballLost = false

function startIdEntry() {
    state = "CZEKAJ"
    basic.showString("ID")
    digit = 0
    digitNumber = 1
    basic.showNumber(digit)
    state = "ID"
}

function confirmDigit() {
    state = "CZEKAJ"
    if (digitNumber == 1) {
        // zapisanie dziesiątek i przejście do jedności
        tens = digit
        digit = 0
        digitNumber = 2
        basic.clearScreen()
        basic.pause(300)
        basic.showNumber(digit)
        state = "ID"
    } else {
        playerId = tens * 10 + digit
        if (playerId == 0) {
            // ID 00 jest niepoprawne
            basic.showIcon(IconNames.No)
            basic.pause(1000)
            startIdEntry()
        } else {
            basic.showString("ID" + playerId)
            startGame()
        }
    }
}

function startGame() {
    paddleX = 1
    bricks = [1, 1, 1, 1, 1]
    score = 0
    lives = 3
    speed = 400
    resetBall()
    draw()
    basic.pause(500)
    state = "GRA"
}

// piłka startuje nad paletką i leci w górę
function resetBall() {
    ballX = paddleX
    ballY = 3
    dirX = 1
    dirY = -1
    ballLost = false
}

function draw() {
    basic.clearScreen()
    // klocki - słabiej świecące
    for (let i = 0; i <= 4; i++) {
        if (bricks[i] == 1) {
            led.plotBrightness(i, 0, 60)
        }
    }
    // paletka
    led.plot(paddleX, 4)
    led.plot(paddleX + 1, 4)
    // piłka
    led.plot(ballX, ballY)
}

function moveBall() {
    let nextX = ballX + dirX
    let nextY = ballY + dirY

    // odbicie od lewej i prawej ściany
    if (nextX < 0 || nextX > 4) {
        dirX = -dirX
        nextX = ballX + dirX
    }

    // odbicie od górnej ściany
    if (nextY < 0) {
        dirY = 1
        nextY = ballY + dirY
    }

    // trafienie w klocek
    if (nextY == 0 && bricks[nextX] == 1) {
        bricks[nextX] = 0
        score += 1
        dirY = 1
        nextY = ballY + dirY
        // wszystkie klocki rozbite - nowa plansza, szybsza piłka
        if (bricks.indexOf(1) < 0) {
            bricks = [1, 1, 1, 1, 1]
            speed = Math.max(150, speed - 50)
        }
    }

    // dolny rząd - paletka albo utrata piłki
    if (nextY == 4) {
        if (nextX == paddleX || nextX == paddleX + 1) {
            // lewa połowa paletki odbija w lewo, prawa w prawo
            if (nextX == paddleX) {
                dirX = -1
            } else {
                dirX = 1
            }
            dirY = -1
            // piłka odbija się pionowo, dzięki temu trafia we wszystkie kolumny
            nextX = ballX
            nextY = ballY + dirY
        } else {
            ballLost = true
        }
    }

    ballX = nextX
    ballY = nextY
}

function loseLife() {
    state = "CZEKAJ"
    lives -= 1
    draw()
    basic.pause(500)
    if (lives > 0) {
        // pokazanie liczby pozostałych żyć i dalsza gra
        basic.showIcon(IconNames.Heart)
        basic.showNumber(lives)
        basic.pause(500)
        resetBall()
        draw()
        basic.pause(500)
        state = "GRA"
    } else {
        gameOver()
    }
}

function gameOver() {
    // wysłanie wyniku do komputera (bridge)
    serial.writeLine("SCORE;" + playerId + ";" + score)
    basic.showIcon(IconNames.Sad)
    basic.pause(1000)
    basic.showNumber(score)
    basic.pause(1000)
    // kolejny gracz wpisuje swoje ID
    startIdEntry()
}

input.onButtonPressed(Button.A, function () {
    if (state == "ID") {
        digit -= 1
        if (digit < 0) {
            digit = 9
        }
        basic.showNumber(digit)
    } else if (state == "GRA" && paddleX > 0) {
        paddleX -= 1
        draw()
    }
})

input.onButtonPressed(Button.B, function () {
    if (state == "ID") {
        digit += 1
        if (digit > 9) {
            digit = 0
        }
        basic.showNumber(digit)
    } else if (state == "GRA" && paddleX < 3) {
        paddleX += 1
        draw()
    }
})

input.onButtonPressed(Button.AB, function () {
    if (state == "ID") {
        confirmDigit()
    }
})

basic.forever(function () {
    if (state == "GRA") {
        basic.pause(speed)
        if (state == "GRA") {
            moveBall()
            if (ballLost) {
                loseLife()
            } else {
                draw()
            }
        }
    }
})

serial.setBaudRate(BaudRate.BaudRate115200)
startIdEntry()