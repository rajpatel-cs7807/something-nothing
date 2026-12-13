package app.somethingnothing.auth;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

import jakarta.validation.Validation;
import jakarta.validation.Validator;

/** The app must refuse to boot with missing or malformed visitor credentials. */
class VisitorPropertiesTests {

    private static final String VALID_HASH =
            "$2a$12$qGArTpcNU1BbpwdJeMY.dOjMw47qRLID/WphoMZh2V68tfp027k8O";

    private final Validator validator = Validation.buildDefaultValidatorFactory().getValidator();

    @Test
    void acceptsAUsernameAndBcryptHash() {
        assertThat(validator.validate(new VisitorProperties("guest", VALID_HASH))).isEmpty();
    }

    @Test
    void acceptsAQuotedHashFromADotEnvFile() {
        VisitorProperties properties = new VisitorProperties("'guest'", "'" + VALID_HASH + "'");
        assertThat(validator.validate(properties)).isEmpty();
        assertThat(properties.passwordHash()).isEqualTo(VALID_HASH);
        assertThat(properties.username()).isEqualTo("guest");
    }

    @Test
    void neverPrintsTheHash() {
        assertThat(new VisitorProperties("guest", VALID_HASH).toString()).doesNotContain(VALID_HASH);
    }

    @Test
    void rejectsMissingValues() {
        assertThat(validator.validate(new VisitorProperties("", ""))).hasSize(3);
    }

    @Test
    void rejectsAPlaintextPasswordInPlaceOfAHash() {
        assertThat(validator.validate(new VisitorProperties("guest", "something")))
                .singleElement()
                .satisfies(v -> assertThat(v.getMessage()).contains("BCrypt"));
    }
}
