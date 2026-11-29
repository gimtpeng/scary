#pragma once
#ifndef NOMINMAX
#define NOMINMAX
#endif
#include <windows.h>
#include <GL/gl.h>
#include <cmath>
#include "World.hpp"

namespace lucid {

struct ChaserEntity {
    bool active = false;
    float x = 0.0f;
    float z = 32.5f;
    float animTime = 0.0f;

    void start(float startX, float startZ) {
        active = true;
        x = startX;
        z = startZ;
        animTime = 0.0f;
    }

    void stop() { active = false; }

    // Returns true if caught player
    bool update(float dt, float px, float pz, float speed) {
        if (!active) return false;
        animTime += dt * 14.0f;
        float dx = px - x;
        float dz = pz - z;
        float dist = std::sqrt(dx * dx + dz * dz);
        if (dist > 0.01f) {
            x += (dx / dist) * speed * dt;
            z += (dz / dist) * speed * dt;
        }
        return dist < 0.95f;
    }

    void render(float px, float pz, bool babyMode) const {
        if (!active) return;
        float yawDeg = std::atan2(px - x, pz - z) * 57.29578f;
        float bob = std::fabs(std::sin(animTime)) * 0.12f;

        glPushMatrix();
        glTranslatef(x, bob, z);
        glRotatef(yawDeg, 0.0f, 1.0f, 0.0f);

        if (babyMode) {
            // Adorable blushing white ghost in Baby Mode
            World::drawBox(0.0f, 1.35f, 0.0f, 0.62f, 0.85f, 0.45f, 1.0f, 0.96f, 0.98f);
            World::drawBox(-0.14f, 1.48f, 0.24f, 0.09f, 0.11f, 0.04f, 0.15f, 0.12f, 0.2f);
            World::drawBox(0.14f, 1.48f, 0.24f, 0.09f, 0.11f, 0.04f, 0.15f, 0.12f, 0.2f);
            World::drawBox(-0.22f, 1.36f, 0.24f, 0.10f, 0.06f, 0.04f, 1.0f, 0.58f, 0.74f);
            World::drawBox(0.22f, 1.36f, 0.24f, 0.10f, 0.06f, 0.04f, 1.0f, 0.58f, 0.74f);
            glPopMatrix();
            return;
        }

        // Articulated 3D Running Humanoid Monster
        float stride = std::sin(animTime) * 42.0f;

        // Left & Right Legs
        glPushMatrix();
        glTranslatef(-0.14f, 0.95f, 0.0f);
        glRotatef(stride, 1.0f, 0.0f, 0.0f);
        World::drawBox(0.0f, -0.45f, 0.0f, 0.15f, 0.92f, 0.15f, 0.08f, 0.08f, 0.10f);
        glPopMatrix();

        glPushMatrix();
        glTranslatef(0.14f, 0.95f, 0.0f);
        glRotatef(-stride, 1.0f, 0.0f, 0.0f);
        World::drawBox(0.0f, -0.45f, 0.0f, 0.15f, 0.92f, 0.15f, 0.08f, 0.08f, 0.10f);
        glPopMatrix();

        // Hunched Emaciated Torso
        glPushMatrix();
        glTranslatef(0.0f, 1.35f, 0.05f);
        glRotatef(12.0f, 1.0f, 0.0f, 0.0f);
        World::drawBox(0.0f, 0.0f, 0.0f, 0.42f, 0.74f, 0.22f, 0.10f, 0.10f, 0.12f);

        // Reaching Arms
        glPushMatrix();
        glTranslatef(-0.27f, 0.24f, 0.05f);
        glRotatef(-55.0f - stride * 0.5f, 1.0f, 0.0f, 0.0f);
        World::drawBox(0.0f, -0.35f, 0.0f, 0.10f, 0.75f, 0.10f, 0.65f, 0.62f, 0.58f);
        glPopMatrix();

        glPushMatrix();
        glTranslatef(0.27f, 0.24f, 0.05f);
        glRotatef(-55.0f + stride * 0.5f, 1.0f, 0.0f, 0.0f);
        World::drawBox(0.0f, -0.35f, 0.0f, 0.10f, 0.75f, 0.10f, 0.65f, 0.62f, 0.58f);
        glPopMatrix();

        // Uncanny Twitching Sculpted Head + Hollow Eyes + Screaming Mouth
        float twitch = std::sin(animTime * 4.7f) * 18.0f;
        glPushMatrix();
        glTranslatef(0.0f, 0.56f, 0.08f);
        glRotatef(18.0f + twitch, 0.0f, 0.0f, 1.0f);
        World::drawBox(0.0f, 0.0f, 0.0f, 0.28f, 0.36f, 0.28f, 0.78f, 0.75f, 0.70f);
        // Dark hair cap
        World::drawBox(0.0f, 0.14f, -0.02f, 0.30f, 0.12f, 0.30f, 0.04f, 0.04f, 0.05f);
        // Hollow eyes with crimson pupils
        World::drawBox(-0.07f, 0.04f, 0.145f, 0.07f, 0.06f, 0.02f, 0.03f, 0.01f, 0.02f);
        World::drawBox(0.07f, 0.04f, 0.145f, 0.07f, 0.06f, 0.02f, 0.03f, 0.01f, 0.02f);
        World::drawBox(-0.07f, 0.04f, 0.156f, 0.02f, 0.02f, 0.01f, 0.95f, 0.1f, 0.15f);
        World::drawBox(0.07f, 0.04f, 0.156f, 0.02f, 0.02f, 0.01f, 0.95f, 0.1f, 0.15f);
        // Wide gaping bloodied mouth
        World::drawBox(0.0f, -0.08f, 0.145f, 0.15f, 0.13f, 0.02f, 0.25f, 0.02f, 0.04f);
        glPopMatrix();

        glPopMatrix();
        glPopMatrix();
    }
};

} // namespace lucid
