package com.campusdesk.reservation.rules;

import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.HashSet;
import java.util.List;

/** SR-26: a series covers the same weekday in at most {@link #MAX_WEEKS} weeks; weeks may be left out. */
public class WeeklySeriesRule {

    public static final int MAX_WEEKS = 4;

    public void check(int weeks) {
        if (weeks < 1 || weeks > MAX_WEEKS) {
            throw new ReservationRuleViolation("Choose at most " + MAX_WEEKS + " weeks");
        }
    }

    public void check(List<LocalDate> dates) {
        check(dates.size());
        LocalDate first = dates.stream().min(LocalDate::compareTo).orElseThrow();
        boolean weekly = dates.stream().mapToLong(date -> ChronoUnit.DAYS.between(first, date))
                .allMatch(days -> days % 7 == 0 && days < MAX_WEEKS * 7L);
        if (!weekly || new HashSet<>(dates).size() != dates.size()) {
            throw new ReservationRuleViolation(
                    "Choose different weeks of the same weekday, within " + MAX_WEEKS + " weeks");
        }
    }
}
