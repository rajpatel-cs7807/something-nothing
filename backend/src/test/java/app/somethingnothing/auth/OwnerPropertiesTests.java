package app.somethingnothing.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import org.junit.jupiter.api.Test;

class OwnerPropertiesTests {

    private static final String HASH = "$2a$12$TbjjxHVx1/0QAbYFKrTTvuCdfXhZAzYIcGBQqEPasLrugA5IbWF/G";

    @Test
    void isOptional() {
        assertThat(new OwnerProperties("", "").configured()).isFalse();
        assertThat(new OwnerProperties("owner", HASH).configured()).isTrue();
    }

    @Test
    void refusesHalfAConfiguration() {
        assertThatThrownBy(() -> new OwnerProperties("owner", "")).isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> new OwnerProperties("", HASH)).isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void refusesAPlainTextPassword() {
        assertThatThrownBy(() -> new OwnerProperties("owner", "hunter2")).isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void acceptsAQuotedHash() {
        assertThat(new OwnerProperties("owner", "'" + HASH + "'").passwordHash()).isEqualTo(HASH);
        assertThat(new OwnerProperties("owner", "\"" + HASH + "\"").passwordHash()).isEqualTo(HASH);
    }

    @Test
    void neverPrintsTheHash() {
        assertThat(new OwnerProperties("owner", HASH).toString()).doesNotContain(HASH);
    }
}
