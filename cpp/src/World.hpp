#pragma once
#ifndef NOMINMAX
#define NOMINMAX
#endif
#include <windows.h>
#include <GL/gl.h>
#include <cmath>
#include <string>
#include <vector>
#include "GameState.hpp"

namespace lucid {

struct AABB {
    float minX, maxX, minZ, maxZ;
};

struct World {
    bool doorOpen = false;
    bool wardrobeOpen = false;
    float fanAngle = 0.0f;
    float flickerTime = 0.0f;
    float hallLightLevels[5] = {0.9f, 0.9f, 0.9f, 0.9f, 0.9f};
    std::vector<AABB> colliders;

    World() {
        // Static furniture colliders (Bedroom + 5 side rooms)
        colliders.push_back({-1.05f, 1.05f, -3.38f, -2.52f}); // Desk
        colliders.push_back({-4.05f, -2.45f, 1.05f, 3.25f});  // Bed
        colliders.push_back({2.95f, 4.15f, -3.30f, -2.56f});  // Wardrobe
        colliders.push_back({3.40f, 4.30f, 0.90f, 2.80f});    // Sofa
        colliders.push_back({1.75f, 2.95f, 2.85f, 3.35f});    // TV stand
        colliders.push_back({3.45f, 4.45f, 8.50f, 10.50f});   // Bathtub
        colliders.push_back({-4.55f, -3.85f, 14.0f, 16.2f});  // Storage rack
        colliders.push_back({-4.55f, -3.70f, 25.9f, 28.3f});  // Kitchen counter
        colliders.push_back({3.10f, 3.90f, 29.7f, 30.5f});    // Washing machine
    }

    static void drawBox(float cx, float cy, float cz, float sx, float sy, float sz,
                        float r, float g, float b) {
        float hx = sx * 0.5f, hy = sy * 0.5f, hz = sz * 0.5f;
        glColor3f(r, g, b);
        glBegin(GL_QUADS);
        // Front (+Z)
        glNormal3f(0, 0, 1);
        glVertex3f(cx - hx, cy - hy, cz + hz);
        glVertex3f(cx + hx, cy - hy, cz + hz);
        glVertex3f(cx + hx, cy + hy, cz + hz);
        glVertex3f(cx - hx, cy + hy, cz + hz);
        // Back (-Z)
        glNormal3f(0, 0, -1);
        glVertex3f(cx + hx, cy - hy, cz - hz);
        glVertex3f(cx - hx, cy - hy, cz - hz);
        glVertex3f(cx - hx, cy + hy, cz - hz);
        glVertex3f(cx + hx, cy + hy, cz - hz);
        // Left (-X)
        glNormal3f(-1, 0, 0);
        glVertex3f(cx - hx, cy - hy, cz - hz);
        glVertex3f(cx - hx, cy - hy, cz + hz);
        glVertex3f(cx - hx, cy + hy, cz + hz);
        glVertex3f(cx - hx, cy + hy, cz - hz);
        // Right (+X)
        glNormal3f(1, 0, 0);
        glVertex3f(cx + hx, cy - hy, cz + hz);
        glVertex3f(cx + hx, cy - hy, cz - hz);
        glVertex3f(cx + hx, cy + hy, cz - hz);
        glVertex3f(cx + hx, cy + hy, cz + hz);
        // Top (+Y)
        glNormal3f(0, 1, 0);
        glVertex3f(cx - hx, cy + hy, cz + hz);
        glVertex3f(cx + hx, cy + hy, cz + hz);
        glVertex3f(cx + hx, cy + hy, cz - hz);
        glVertex3f(cx - hx, cy + hy, cz - hz);
        // Bottom (-Y)
        glNormal3f(0, -1, 0);
        glVertex3f(cx - hx, cy - hy, cz - hz);
        glVertex3f(cx + hx, cy - hy, cz - hz);
        glVertex3f(cx + hx, cy - hy, cz + hz);
        glVertex3f(cx - hx, cy - hy, cz + hz);
        glEnd();
    }

    bool isWalkable(float x, float z, float radius = 0.34f) const {
        bool inBedroom = (x > -4.3f + radius && x < 4.3f - radius && z > -3.3f + radius && z < 3.35f - radius);
        bool inDoorway = (doorOpen && x > -0.52f && x < 0.52f && z >= 3.0f && z <= 3.85f);
        bool inHallway = (x > -1.02f + radius && x < 1.02f - radius && z > 3.6f && z < 33.2f - radius);

        bool inBathArch = (x >= 0.7f && x <= 1.4f && z > 8.7f && z < 10.3f);
        bool inBathroom = (x > 1.15f && x < 4.4f - radius && z > 7.6f + radius && z < 11.4f - radius);

        bool inStorageArch = (x >= -1.4f && x <= -0.7f && z > 14.2f && z < 15.8f);
        bool inStorage = (x > -4.5f + radius && x < -1.15f && z > 13.1f + radius && z < 17.1f - radius);

        bool inSpareArch = (x >= 0.7f && x <= 1.4f && z > 20.7f && z < 22.3f);
        bool inSpare = (x > 1.15f && x < 5.0f - radius && z > 19.6f + radius && z < 24.4f - radius);

        bool inKitchenArch = (x >= -1.4f && x <= -0.7f && z > 25.7f && z < 27.5f);
        bool inKitchen = (x > -4.5f + radius && x < -1.15f && z > 24.9f + radius && z < 28.7f - radius);

        bool inLaundryArch = (x >= 0.7f && x <= 1.4f && z > 29.2f && z < 30.8f);
        bool inLaundry = (x > 1.15f && x < 4.0f - radius && z > 28.3f + radius && z < 31.9f - radius);

        if (!(inBedroom || inDoorway || inHallway ||
              inBathArch || inBathroom ||
              inStorageArch || inStorage ||
              inSpareArch || inSpare ||
              inKitchenArch || inKitchen ||
              inLaundryArch || inLaundry)) {
            return false;
        }

        for (const auto& c : colliders) {
            if (x + radius > c.minX && x - radius < c.maxX &&
                z + radius > c.minZ && z - radius < c.maxZ) {
                return false;
            }
        }
        return true;
    }

    void update(float dt, const GameState& st) {
        fanAngle += dt * (st.anomalies.fanFrenzy ? -320.0f : 45.0f);
        flickerTime += dt;
        for (int i = 0; i < 5; ++i) {
            if (st.isBaby()) {
                hallLightLevels[i] = 1.0f;
            } else {
                float wave = std::sin(flickerTime * (13.0f + i * 4.3f) + i * 2.1f);
                hallLightLevels[i] = (wave > -0.25f) ? 0.92f : 0.08f;
            }
        }
    }

    void render(const GameState& st) const {
        float bright = st.isBaby() ? 1.55f : 1.0f;
        float wr = 0.22f * bright, wg = 0.23f * bright, wb = 0.28f * bright;
        float fr = 0.24f * bright, fg = 0.17f * bright, fb = 0.13f * bright;

        // 1. Expanded Bedroom (8.8m x 6.8m)
        drawBox(0.0f, -0.05f, 0.0f, 8.8f, 0.1f, 6.8f, fr, fg, fb);
        drawBox(0.0f, 3.05f, 0.0f, 8.8f, 0.1f, 6.8f, 0.15f * bright, 0.16f * bright, 0.19f * bright);
        drawBox(0.0f, 1.5f, -3.45f, 8.8f, 3.0f, 0.15f, wr, wg, wb);  // North
        drawBox(4.45f, 1.5f, 0.0f, 0.15f, 3.0f, 6.8f, wr, wg, wb);   // East
        drawBox(-4.45f, 1.5f, 0.0f, 0.15f, 3.0f, 6.8f, wr, wg, wb);  // West
        drawBox(-2.5f, 1.5f, 3.45f, 3.8f, 3.0f, 0.15f, wr, wg, wb);  // South-L
        drawBox(2.5f, 1.5f, 3.45f, 3.8f, 3.0f, 0.15f, wr, wg, wb);   // South-R

        // Bedroom Window (Night skyline or Blood-Red Moon anomaly)
        if (st.anomalies.windowRedMoon) {
            drawBox(-4.35f, 1.65f, -0.1f, 0.06f, 1.4f, 2.2f, 0.55f, 0.05f, 0.08f);
        } else {
            drawBox(-4.35f, 1.65f, -0.1f, 0.06f, 1.4f, 2.2f, 0.09f, 0.15f, 0.28f);
        }

        // Bedroom Door
        if (!doorOpen) {
            drawBox(0.0f, 1.12f, 3.45f, 1.18f, 2.24f, 0.08f, 0.32f * bright, 0.21f * bright, 0.14f * bright);
        }

        // Bedroom Furniture: Desk, Monitor, Revolver, Bed, Wardrobe, Sofa, TV, Ceiling Fan
        drawBox(0.0f, 0.76f, -2.95f, 2.1f, 0.08f, 0.85f, 0.30f, 0.21f, 0.15f);
        drawBox(0.0f, 1.24f, -3.02f, 0.90f, 0.58f, 0.06f, 0.12f, 0.45f, 0.62f); // Windows desktop glow
        if (st.gunReady) {
            drawBox(-0.65f, 0.84f, -2.78f, 0.14f, 0.08f, 0.24f, 0.72f, 0.74f, 0.78f);
        }
        drawBox(-3.25f, 0.32f, 2.15f, 1.55f, 0.55f, 2.15f, 0.25f, 0.28f, 0.34f); // Bed
        drawBox(3.55f, 1.08f, -2.94f, 1.15f, 2.15f, 0.68f, 0.28f, 0.19f, 0.13f); // Wardrobe
        drawBox(3.85f, 0.36f, 1.85f, 0.85f, 0.72f, 1.9f, 0.22f, 0.24f, 0.30f);   // Sofa
        drawBox(2.35f, 0.76f, 3.08f, 0.76f, 0.58f, 0.44f,
                st.anomalies.tvStatic ? 0.85f : 0.12f,
                st.anomalies.tvStatic ? 0.18f : 0.14f,
                st.anomalies.tvStatic ? 0.22f : 0.16f); // TV

        // Rotating Ceiling Fan
        glPushMatrix();
        glTranslatef(0.0f, 2.86f, 0.0f);
        glRotatef(fanAngle, 0.0f, 1.0f, 0.0f);
        drawBox(0.0f, 0.0f, 0.0f, 1.6f, 0.03f, 0.14f, 0.26f, 0.18f, 0.12f);
        drawBox(0.0f, 0.0f, 0.0f, 0.14f, 0.03f, 1.6f, 0.26f, 0.18f, 0.12f);
        glPopMatrix();

        // Bloody Footprints anomaly
        if (st.anomalies.bloodFootprints) {
            for (int i = 0; i < 8; ++i) {
                drawBox((i % 2 == 0) ? -0.14f : 0.14f, 0.01f, 2.9f - i * 0.6f, 0.14f, 0.01f, 0.26f, 0.55f, 0.04f, 0.06f);
            }
        }

        // 2. 3x Long 30-Meter Hallway (z: 3.45 .. 33.45)
        drawBox(0.0f, -0.05f, 18.45f, 2.2f, 0.1f, 30.0f, fr, fg, fb);
        drawBox(0.0f, 3.05f, 18.45f, 2.2f, 0.1f, 30.0f, 0.14f * bright, 0.15f * bright, 0.18f * bright);

        // Hallway East & West walls with openings to all 5 side rooms
        drawBox(1.15f, 1.5f, 5.975f, 0.15f, 3.0f, 5.05f, wr, wg, wb);
        drawBox(1.15f, 1.5f, 15.5f, 0.15f, 3.0f, 10.0f, wr, wg, wb);
        drawBox(1.15f, 1.5f, 25.75f, 0.15f, 3.0f, 6.5f, wr, wg, wb);
        drawBox(1.15f, 1.5f, 32.225f, 0.15f, 3.0f, 2.45f, wr, wg, wb);

        drawBox(-1.15f, 1.5f, 8.725f, 0.15f, 3.0f, 10.55f, wr, wg, wb);
        drawBox(-1.15f, 1.5f, 20.75f, 0.15f, 3.0f, 9.5f, wr, wg, wb);
        drawBox(-1.15f, 1.5f, 30.575f, 0.15f, 3.0f, 5.75f, wr, wg, wb);

        // Front Entrance Door at z = 33.45
        drawBox(0.0f, 1.5f, 33.5f, 2.2f, 3.0f, 0.15f, 0.18f, 0.20f, 0.25f);

        // 5 Flickering Fluorescent Ceiling Fixtures along the 30m Hallway
        const float lampZs[5] = {7.0f, 13.0f, 19.0f, 25.0f, 31.0f};
        for (int i = 0; i < 5; ++i) {
            float lvl = hallLightLevels[i];
            float cr = (st.phase == Phase::Chase && !st.isBaby()) ? lvl : lvl * 0.85f;
            float cg = (st.phase == Phase::Chase && !st.isBaby()) ? lvl * 0.15f : lvl * 0.92f;
            float cb = (st.phase == Phase::Chase && !st.isBaby()) ? lvl * 0.18f : lvl;
            drawBox(0.0f, 2.94f, lampZs[i], 0.16f, 0.06f, 1.2f, cr, cg, cb);
        }

        // 3. Connected Rooms: Bathroom, Storage, Spare Room, Kitchen, Laundry
        // Bathroom (East, z: 7.5..11.5)
        drawBox(2.8f, -0.05f, 9.5f, 3.4f, 0.1f, 4.0f, 0.24f * bright, 0.30f * bright, 0.34f * bright);
        drawBox(4.55f, 1.5f, 9.5f, 0.15f, 3.0f, 4.0f, 0.24f * bright, 0.30f * bright, 0.34f * bright);
        drawBox(2.8f, 1.5f, 7.45f, 3.4f, 3.0f, 0.15f, 0.24f * bright, 0.30f * bright, 0.34f * bright);
        drawBox(2.8f, 1.5f, 11.55f, 3.4f, 3.0f, 0.15f, 0.24f * bright, 0.30f * bright, 0.34f * bright);
        drawBox(3.95f, 0.30f, 9.5f, 0.95f, 0.6f, 2.0f, 0.72f, 0.76f, 0.80f); // Bathtub

        // Storage Room (West, z: 13.0..17.2)
        drawBox(-2.85f, -0.05f, 15.1f, 3.5f, 0.1f, 4.2f, fr, fg, fb);
        drawBox(-4.65f, 1.5f, 15.1f, 0.15f, 3.0f, 4.2f, wr, wg, wb);
        drawBox(-2.85f, 1.5f, 12.95f, 3.5f, 3.0f, 0.15f, wr, wg, wb);
        drawBox(-2.85f, 1.5f, 17.25f, 3.5f, 3.0f, 0.15f, wr, wg, wb);
        float boxY = st.anomalies.storageFloating ? (1.1f + std::sin(flickerTime * 3.0f) * 0.2f) : 0.35f;
        drawBox(-2.9f, boxY, 16.0f, 0.7f, 0.6f, 0.7f, 0.45f, 0.34f, 0.22f);

        // Spare Room (East, z: 19.5..24.5)
        drawBox(3.1f, -0.05f, 22.0f, 4.0f, 0.1f, 5.0f, fr, fg, fb);
        drawBox(5.15f, 1.5f, 22.0f, 0.15f, 3.0f, 5.0f, wr, wg, wb);
        drawBox(3.1f, 1.5f, 19.45f, 4.0f, 3.0f, 0.15f, wr, wg, wb);
        drawBox(3.1f, 1.5f, 24.55f, 4.0f, 3.0f, 0.15f, wr, wg, wb);
        drawBox(3.6f, 0.48f, 22.8f, 0.5f, 0.5f, 0.5f, 0.32f, 0.22f, 0.14f); // Spare chair

        // Kitchen (West, z: 24.8..28.8)
        drawBox(-2.85f, -0.05f, 26.8f, 3.5f, 0.1f, 4.0f, 0.20f * bright, 0.22f * bright, 0.24f * bright);
        drawBox(-4.65f, 1.5f, 26.8f, 0.15f, 3.0f, 4.0f, wr, wg, wb);
        drawBox(-2.85f, 1.5f, 24.75f, 3.5f, 3.0f, 0.15f, wr, wg, wb);
        drawBox(-2.85f, 1.5f, 28.85f, 3.5f, 3.0f, 0.15f, wr, wg, wb);
        drawBox(-4.15f, 0.45f, 27.1f, 0.85f, 0.9f, 2.4f, 0.26f, 0.28f, 0.32f); // Counter

        // Laundry Room (East, z: 28.2..32.0)
        drawBox(2.6f, -0.05f, 30.1f, 3.0f, 0.1f, 3.8f, 0.20f * bright, 0.22f * bright, 0.24f * bright);
        drawBox(4.15f, 1.5f, 30.1f, 0.15f, 3.0f, 3.8f, wr, wg, wb);
        drawBox(2.6f, 1.5f, 28.15f, 3.0f, 3.0f, 0.15f, wr, wg, wb);
        drawBox(2.6f, 1.5f, 32.05f, 3.0f, 3.0f, 0.15f, wr, wg, wb);
        drawBox(3.5f, 0.46f, 30.1f, 0.76f, 0.92f, 0.76f,
                st.anomalies.washerBlood ? 0.65f : 0.75f,
                st.anomalies.washerBlood ? 0.12f : 0.78f,
                st.anomalies.washerBlood ? 0.14f : 0.82f);
    }
};

} // namespace lucid
