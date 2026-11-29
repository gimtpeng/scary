#define WIN32_LEAN_AND_MEAN
#define NOMINMAX
#include <windows.h>
#include <GL/gl.h>
#include <GL/glu.h>
#include <cmath>
#include <cstdio>
#include <string>

#include "GameState.hpp"
#include "World.hpp"
#include "Entities.hpp"

using namespace lucid;

static GameState g_state;
static World g_world;
static ChaserEntity g_chaser;

static float g_px = 0.0f, g_py = 1.62f, g_pz = -1.25f;
static float g_yaw = 0.0f, g_pitch = 0.0f;
static bool g_seated = false;
static bool g_keys[256] = {};
static bool g_running = true;
static bool g_mouseLocked = true;
static HWND g_hwnd = nullptr;

static void lockCursorToCenter(HWND hwnd) {
    RECT rc;
    GetClientRect(hwnd, &rc);
    POINT center = {(rc.right - rc.left) / 2, (rc.bottom - rc.top) / 2};
    ClientToScreen(hwnd, &center);
    SetCursorPos(center.x, center.y);
}

static void updateWindowTitle() {
    char buf[256];
    const char* diffStr = (g_state.difficulty == Difficulty::Baby) ? "BABY"
                        : (g_state.difficulty == Difficulty::Easy) ? "EASY"
                        : (g_state.difficulty == Difficulty::Nightmare) ? "NIGHTMARE" : "NORMAL";
    int total = static_cast<int>(std::fabs(g_state.clockSec)) % 86400;
    int hh = total / 3600;
    int mm = (total % 3600) / 60;
    int ss = total % 60;

    std::snprintf(buf, sizeof(buf),
        "LUCID CHECK (C++17) | DAY %d/5 | %02d:%02d:%02d | %s | [WASD] Move [Shift] Sprint [E] Door/Inspect [F] Shoot Self [G] Leave Gun [1-4] Diff [ESC] Quit",
        g_state.day, hh, mm, ss, diffStr);
    SetWindowTextA(g_hwnd, buf);
}

static LRESULT CALLBACK WndProc(HWND hwnd, UINT msg, WPARAM wParam, LPARAM lParam) {
    switch (msg) {
        case WM_CLOSE:
        case WM_DESTROY:
            g_running = false;
            PostQuitMessage(0);
            return 0;
        case WM_KEYDOWN:
            if (wParam < 256) g_keys[wParam] = true;
            if (wParam == VK_ESCAPE) {
                g_running = false;
                PostQuitMessage(0);
            } else if (wParam == 'E') {
                // Toggle bedroom door if nearby
                if (std::fabs(g_px) < 1.2f && std::fabs(g_pz - 3.45f) < 1.6f) {
                    g_world.doorOpen = !g_world.doorOpen;
                    Beep(320, 70);
                } else {
                    g_state.cluesChecked++;
                    Beep(580, 45);
                }
            } else if (wParam == VK_SPACE) {
                g_seated = !g_seated;
                if (g_seated) { g_px = 0.0f; g_py = 1.32f; g_pz = -2.12f; }
                else { g_py = 1.62f; g_pz = -1.25f; }
            } else if (wParam == 'F') {
                // Pull trigger to wake up from dream
                Beep(110, 160);
                if (g_state.isDream) {
                    g_chaser.stop();
                    g_state.advanceDreamEscape();
                    g_px = 0.0f; g_pz = -1.25f; g_yaw = 0.0f;
                    MessageBoxA(hwnd, "You woke up from the dream! Stay sharp.", "LUCID CHECK", MB_OK);
                } else {
                    MessageBoxA(hwnd, "DEATH ENDING 1: Tragic Misjudgment. It was reality...", "LUCID CHECK", MB_OK | MB_ICONERROR);
                    g_state.resetRun(g_state.difficulty);
                    g_px = 0.0f; g_pz = -1.25f;
                }
            } else if (wParam == 'G') {
                // Leave gun (accept reality)
                if (!g_state.isDream) {
                    g_state.advanceNextDay();
                    if (g_state.phase == Phase::EndingClear) {
                        MessageBoxA(hwnd, "FINAL SURVIVAL ENDING: Morning Sunlight! You survived all 5 nights!", "LUCID CHECK", MB_OK | MB_ICONINFORMATION);
                        g_state.resetRun(g_state.difficulty);
                    } else {
                        MessageBoxA(hwnd, "Night survived! Advancing to next night...", "LUCID CHECK", MB_OK);
                    }
                    g_px = 0.0f; g_pz = -1.25f;
                } else {
                    MessageBoxA(hwnd, "DEATH ENDING 2: Hands From Behind! You stayed in a dream...", "LUCID CHECK", MB_OK | MB_ICONERROR);
                    g_state.resetRun(g_state.difficulty);
                    g_px = 0.0f; g_pz = -1.25f;
                }
            } else if (wParam == '1') { g_state.resetRun(Difficulty::Baby); g_px = 0.0f; g_pz = -1.25f; }
            else if (wParam == '2') { g_state.resetRun(Difficulty::Easy); g_px = 0.0f; g_pz = -1.25f; }
            else if (wParam == '3') { g_state.resetRun(Difficulty::Normal); g_px = 0.0f; g_pz = -1.25f; }
            else if (wParam == '4') { g_state.resetRun(Difficulty::Nightmare); g_px = 0.0f; g_pz = -1.25f; }
            return 0;
        case WM_KEYUP:
            if (wParam < 256) g_keys[wParam] = false;
            return 0;
    }
    return DefWindowProcA(hwnd, msg, wParam, lParam);
}

int WINAPI WinMain(HINSTANCE hInstance, HINSTANCE, LPSTR, int nCmdShow) {
    WNDCLASSA wc = {};
    wc.lpfnWndProc = WndProc;
    wc.hInstance = hInstance;
    wc.lpszClassName = "LucidCheckCppClass";
    wc.hCursor = LoadCursor(nullptr, IDC_ARROW);
    RegisterClassA(&wc);

    g_hwnd = CreateWindowExA(0, wc.lpszClassName, "LUCID CHECK (C++17)",
        WS_OVERLAPPEDWINDOW | WS_VISIBLE,
        CW_USEDEFAULT, CW_USEDEFAULT, 1280, 720,
        nullptr, nullptr, hInstance, nullptr);

    HDC hdc = GetDC(g_hwnd);
    PIXELFORMATDESCRIPTOR pfd = {};
    pfd.nSize = sizeof(pfd);
    pfd.nVersion = 1;
    pfd.dwFlags = PFD_DRAW_TO_WINDOW | PFD_SUPPORT_OPENGL | PFD_DOUBLEBUFFER;
    pfd.iPixelType = PFD_TYPE_RGBA;
    pfd.cColorBits = 32;
    pfd.cDepthBits = 24;
    int pf = ChoosePixelFormat(hdc, &pfd);
    SetPixelFormat(hdc, pf, &pfd);

    HGLRC hrc = wglCreateContext(hdc);
    wglMakeCurrent(hdc, hrc);

    glEnable(GL_DEPTH_TEST);
    glEnable(GL_FOG);
    ShowCursor(FALSE);
    lockCursorToCenter(g_hwnd);

    LARGE_INTEGER freq, prevTime, nowTime;
    QueryPerformanceFrequency(&freq);
    QueryPerformanceCounter(&prevTime);

    MSG msg;
    float titleTimer = 0.0f;

    while (g_running) {
        while (PeekMessageA(&msg, nullptr, 0, 0, PM_REMOVE)) {
            TranslateMessage(&msg);
            DispatchMessageA(&msg);
        }

        QueryPerformanceCounter(&nowTime);
        float dt = static_cast<float>(nowTime.QuadPart - prevTime.QuadPart) / static_cast<float>(freq.QuadPart);
        prevTime = nowTime;
        if (dt > 0.05f) dt = 0.05f;

        // Raw mouse look locked to window center
        if (GetForegroundWindow() == g_hwnd && g_mouseLocked) {
            RECT rc;
            GetClientRect(g_hwnd, &rc);
            POINT center = {(rc.right - rc.left) / 2, (rc.bottom - rc.top) / 2};
            POINT cur;
            GetCursorPos(&cur);
            ScreenToClient(g_hwnd, &cur);
            int dx = cur.x - center.x;
            int dy = cur.y - center.y;
            if (dx != 0 || dy != 0) {
                g_yaw -= dx * 0.0025f;
                g_pitch = std::max(-1.2f, std::min(1.2f, g_pitch - dy * 0.0025f));
                lockCursorToCenter(g_hwnd);
            }
        }

        // First-person movement
        if (!g_seated) {
            float fwd = (g_keys['W'] ? 1.0f : 0.0f) - (g_keys['S'] ? 1.0f : 0.0f);
            float str = (g_keys['D'] ? 1.0f : 0.0f) - (g_keys['A'] ? 1.0f : 0.0f);
            float spd = g_keys[VK_SHIFT] ? 4.4f : 2.6f;
            float sinY = std::sin(g_yaw), cosY = std::cos(g_yaw);
            float nx = g_px + (-sinY * fwd + cosY * str) * spd * dt;
            float nz = g_pz + (-cosY * fwd - sinY * str) * spd * dt;
            if (g_world.isWalkable(nx, g_pz)) g_px = nx;
            if (g_world.isWalkable(g_px, nz)) g_pz = nz;
        }

        // Clock & corridor chase trigger down the 30m hallway
        g_state.loopElapsed += dt;
        if (g_state.anomalies.clockBroken) g_state.clockSec -= dt * 5.0f;
        else g_state.clockSec += dt * 3.0f;

        if (g_state.isDream && !g_chaser.active && g_pz > 22.0f) {
            g_state.phase = Phase::Chase;
            g_state.gunReady = true;
            g_chaser.start(0.0f, 32.8f);
            Beep(180, 220);
        }

        g_world.update(dt, g_state);
        if (g_chaser.update(dt, g_px, g_pz, g_state.getChaseSpeed())) {
            g_chaser.stop();
            MessageBoxA(g_hwnd, "CAUGHT IN THE 30M CORRIDOR!", "LUCID CHECK", MB_OK | MB_ICONERROR);
            g_state.resetRun(g_state.difficulty);
            g_px = 0.0f; g_pz = -1.25f;
        }

        titleTimer += dt;
        if (titleTimer > 0.25f) {
            titleTimer = 0.0f;
            updateWindowTitle();
        }

        // OpenGL Render
        RECT rc;
        GetClientRect(g_hwnd, &rc);
        int w = std::max(1, static_cast<int>(rc.right - rc.left));
        int h = std::max(1, static_cast<int>(rc.bottom - rc.top));
        glViewport(0, 0, w, h);

        float fogColor[4] = {
            g_state.isBaby() ? 0.22f : 0.02f,
            g_state.isBaby() ? 0.21f : 0.02f,
            g_state.isBaby() ? 0.26f : 0.03f,
            1.0f
        };
        glClearColor(fogColor[0], fogColor[1], fogColor[2], 1.0f);
        glFogfv(GL_FOG_COLOR, fogColor);
        glFogf(GL_FOG_DENSITY, g_state.isBaby() ? 0.02f : 0.075f);
        glClear(GL_COLOR_BUFFER_BIT | GL_DEPTH_BUFFER_BIT);

        glMatrixMode(GL_PROJECTION);
        glLoadIdentity();
        gluPerspective(72.0, static_cast<double>(w) / static_cast<double>(h), 0.1, 60.0);

        glMatrixMode(GL_MODELVIEW);
        glLoadIdentity();
        float lookX = g_px - std::sin(g_yaw) * std::cos(g_pitch);
        float lookY = g_py + std::sin(g_pitch);
        float lookZ = g_pz - std::cos(g_yaw) * std::cos(g_pitch);
        gluLookAt(g_px, g_py, g_pz, lookX, lookY, lookZ, 0.0, 1.0, 0.0);

        g_world.render(g_state);
        g_chaser.render(g_px, g_pz, g_state.isBaby());

        SwapBuffers(hdc);
    }

    ShowCursor(TRUE);
    wglMakeCurrent(nullptr, nullptr);
    wglDeleteContext(hrc);
    ReleaseDC(g_hwnd, hdc);
    return 0;
}
