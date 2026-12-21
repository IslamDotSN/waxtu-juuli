package app.aflaha.api.treasure;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.random.RandomGenerator;

/** Tirage pondéré parmi les cadeaux encore éligibles. */
public final class TreasureDraw {

    public record Weights(
            double sameChestPenalty,
            double newChestBonus,
            double continueChestBonus,
            double almostCompleteBonus,
            int almostCompleteRemaining) {
        public static Weights defaults() {
            return new Weights(0.25, 1.4, 1.0, 1.8, 1);
        }
    }

    public record Candidate(
            UUID giftId, UUID chestId, double chestWeight, boolean discovered, int remaining, int total) {}

    private TreasureDraw() {}

    public static double weight(Candidate c, Weights w, UUID lastChestId) {
        double value = Math.max(0.0001, c.chestWeight());
        if (!c.discovered()) value *= w.newChestBonus();
        else value *= w.continueChestBonus();
        if (lastChestId != null && lastChestId.equals(c.chestId())) value *= w.sameChestPenalty();
        if (c.discovered() && c.remaining() <= w.almostCompleteRemaining()) value *= w.almostCompleteBonus();
        return value;
    }

    public static Candidate pick(List<Candidate> candidates, Weights weights, UUID lastChestId, RandomGenerator random) {
        if (candidates.isEmpty()) return null;
        double total = 0;
        List<Double> scores = new ArrayList<>(candidates.size());
        for (Candidate c : candidates) {
            double s = weight(c, weights, lastChestId);
            scores.add(s);
            total += s;
        }
        double ticket = random.nextDouble() * total;
        double cursor = 0;
        for (int i = 0; i < candidates.size(); i++) {
            cursor += scores.get(i);
            if (ticket <= cursor) return candidates.get(i);
        }
        return candidates.getLast();
    }
}
