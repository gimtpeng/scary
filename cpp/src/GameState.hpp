#pragma once
#include <algorithm>
#include <cmath>
#include <cstdlib>
#include <ctime>
#include <random>
#include <set>
#include <string>
#include <vector>

namespace lucid {

enum class Difficulty { Baby, Easy, Normal, Nightmare };
enum class Phase { Playing, Chase, EndingMisjudge, EndingHands, EndingChase, EndingClear };

struct Anomalies {
    bool clockBroken = false;
    bool windowRedMoon = false;
    bool mirrorGhost = false;
    bool wardrobeEntity = false;
    bool tvStatic = false;
    bool dollStaring = false;
    bool fanFrenzy = false;
    bool bloodFootprints = false;
    bool bathMirrorBlood = false;
    bool storageFloating = false;
    bool spareChairTurned = false;
    bool washerBlood = false;
};

struct GameState {
    Difficulty difficulty = Difficulty::Normal;
    Phase phase = Phase::Playing;
    int day = 1;
    int maxDays = 5;
    int dreamsRemaining = 1;
    bool isDream = true;
    bool gunReady = false;
    float loopElapsed = 0.0f;
    float clockSec = 2.0f * 3600.0f + 14.0f * 60.0f;
    int cluesChecked = 0;
    int dreamsEscaped = 0;
    std::set<std::string> checkedIds;
    Anomalies anomalies;
    std::mt19937 rng;

    GameState() : rng(static_cast<unsigned int>(std::time(nullptr))) {
        resetRun(Difficulty::Normal);
    }

    bool isBaby() const { return difficulty == Difficulty::Baby; }

    void resetRun(Difficulty diff) {
        difficulty = diff;
        day = 1;
        cluesChecked = 0;
        dreamsEscaped = 0;
        phase = Phase::Playing;
        dreamsRemaining = rollDreams(day);
        isDream = dreamsRemaining > 0;
        setupLoop();
    }

    int rollDreams(int d) {
        std::uniform_real_distribution<float> dist(0.0f, 1.0f);
        float r = dist(rng);
        if (difficulty == Difficulty::Baby || difficulty == Difficulty::Easy) {
            return (r < 0.15f) ? 0 : 1;
        }
        if (difficulty == Difficulty::Nightmare) {
            return (r < 0.08f) ? 0 : (d >= 3 ? 3 : 2);
        }
        return (r < 0.10f) ? 0 : (d >= 3 ? 2 : 1);
    }

    void setupLoop() {
        phase = Phase::Playing;
        gunReady = false;
        loopElapsed = 0.0f;
        checkedIds.clear();
        clockSec = (1 + day) * 3600.0f + 14.0f * 60.0f;
        anomalies = Anomalies{};

        if (!isDream) return;

        int count = (difficulty == Difficulty::Baby || difficulty == Difficulty::Easy) ? 5
                    : (difficulty == Difficulty::Nightmare) ? 2 : 3;

        std::vector<int> pool = {0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11};
        std::shuffle(pool.begin(), pool.end(), rng);
        for (int i = 0; i < count && i < static_cast<int>(pool.size()); ++i) {
            switch (pool[i]) {
                case 0: anomalies.clockBroken = true; break;
                case 1: anomalies.windowRedMoon = true; break;
                case 2: anomalies.mirrorGhost = true; break;
                case 3: anomalies.wardrobeEntity = true; break;
                case 4: anomalies.tvStatic = true; break;
                case 5: anomalies.dollStaring = true; break;
                case 6: anomalies.fanFrenzy = true; break;
                case 7: anomalies.bloodFootprints = true; break;
                case 8: anomalies.bathMirrorBlood = true; break;
                case 9: anomalies.storageFloating = true; break;
                case 10: anomalies.spareChairTurned = true; break;
                case 11: anomalies.washerBlood = true; break;
            }
        }
    }

    void advanceDreamEscape() {
        dreamsEscaped++;
        dreamsRemaining = std::max(0, dreamsRemaining - 1);
        isDream = dreamsRemaining > 0;
        setupLoop();
    }

    void advanceNextDay() {
        if (day >= maxDays) {
            phase = Phase::EndingClear;
            return;
        }
        day++;
        dreamsRemaining = rollDreams(day);
        isDream = dreamsRemaining > 0;
        setupLoop();
    }

    float getChaseSpeed() const {
        if (difficulty == Difficulty::Baby) return 2.4f + day * 0.12f;
        if (difficulty == Difficulty::Easy) return 2.7f + day * 0.15f;
        if (difficulty == Difficulty::Nightmare) return std::min(4.25f, 3.45f + day * 0.17f);
        return std::min(4.05f, 3.05f + day * 0.20f);
    }
};

} // namespace lucid
