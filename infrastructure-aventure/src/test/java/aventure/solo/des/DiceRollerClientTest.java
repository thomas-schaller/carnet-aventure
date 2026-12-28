package aventure.solo.des;

import tools.jackson.databind.json.JsonMapper;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentMatchers;
import java.net.http.*;
import java.util.List;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class DiceRollerClientTest {
    @Test
    @SuppressWarnings("unchecked")
    void delegatesGenericRollAndRejectsAnIncompatibleResponse() throws Exception {
        var http = mock(HttpClient.class);
        HttpResponse<String> response = mock(HttpResponse.class);
        when(http.send(any(HttpRequest.class), ArgumentMatchers.<HttpResponse.BodyHandler<String>>any())).thenReturn(response);
        when(response.statusCode()).thenReturn(200);
        when(response.body()).thenReturn("""
            {"groups":[{"faces":10,"values":[0,9],"modifier":3,"total":12}],"total":12}
            """);
        var client = new DiceRollerClient(JsonMapper.builder().build(), http, "http://dice:8080");
        assertEquals(List.of(0, 9), client.lancer(10, 2, 3));
        verify(http).send(argThat((HttpRequest req) -> req.uri().toString().equals("http://dice:8080/api/v1/rolls")
                && req.method().equals("POST")), ArgumentMatchers.<HttpResponse.BodyHandler<String>>any());
        assertThrows(IllegalStateException.class, () -> client.lancer(12, 2, 3));
        when(response.statusCode()).thenReturn(503);
        assertThrows(IllegalStateException.class, () -> client.lancer(10, 2, 3));
    }
}
